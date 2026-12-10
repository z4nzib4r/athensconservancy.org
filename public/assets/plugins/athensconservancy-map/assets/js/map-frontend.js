( function () {
	// Zoom level at which labels switch from hover-only to always-visible.
	var LABEL_ZOOM_THRESHOLD = 0;

	function initMaps() {
		document.querySelectorAll( '.athcons-map-container' ).forEach( function ( el ) {
			var src    = el.dataset.mapImage;
			var width  = parseInt( el.dataset.imageWidth, 10 );
			var height = parseInt( el.dataset.imageHeight, 10 );

			if ( ! src || ! width || ! height ) {
				return;
			}

			var bounds = [ [ 0, 0 ], [ height, width ] ];

			var map = L.map( el.id, {
				crs:                L.CRS.Simple,
				minZoom:            -4,
				maxZoom:            2,
				zoomSnap:           0,
				zoomDelta:          0.5,
				attributionControl: false,
			} );

			L.imageOverlay( src, bounds ).addTo( map );

			// Ensure Leaflet reads the container's rendered dimensions before
			// fitting bounds — prevents off-center placement on zero-width init.
			map.invalidateSize();
			map.fitBounds( bounds );

			// On small screens the full-map fit is too far out to read, so
			// start one zoom level closer (centered on the same point).
			if ( window.matchMedia( '(max-width: 600px)' ).matches ) {
				map.setZoom( map.getZoom() + 1, { animate: false } );
			}

			// Render preserve pins from inline JSON.
			var dataEl = el.querySelector( '.athcons-map-data' );
			if ( ! dataEl ) {
				return;
			}

			var preserves = JSON.parse( dataEl.textContent || '[]' );
			// Store marker refs for tooltip toggling and sidebar interaction.
			var pins = [];

			// Hover-to-open popups: a short close delay lets the cursor travel
			// from the marker into the popup (e.g. to click "Learn more")
			// without it snapping shut. A popup opened by click/sidebar is
			// "pinned" so it stays put until explicitly dismissed.
			var popupCloseTimer = null;
			var popupPinned     = false;

			function cancelPopupClose() {
				if ( popupCloseTimer ) {
					clearTimeout( popupCloseTimer );
					popupCloseTimer = null;
				}
			}

			function schedulePopupClose() {
				cancelPopupClose();
				popupCloseTimer = setTimeout( function () {
					if ( ! popupPinned ) {
						map.closePopup();
					}
				}, 250 );
			}

			preserves.forEach( function ( p ) {
				// ACF stores CSS-style coordinates (x from left, y from top).
				// Convert to Leaflet CRS.Simple (y increases upward from bottom).
				var lat = height - p.y;
				var lng = p.x;

				var icon = L.divIcon( {
					html:          '<svg width="36" height="41" viewBox="0 0 16 18" xmlns="http://www.w3.org/2000/svg"><polygon points="8,1 15,17 1,17" class="athcons-pin-shape"/><text x="8" y="14" class="athcons-pin-number" text-anchor="middle">' + p.order + '</text></svg>',
					className:     'athcons-map-pin',
					iconSize:      [ 36, 41 ],
					iconAnchor:    [ 18, 41 ],
					popupAnchor:   [ 0, -43 ],
					tooltipAnchor: [ 0, -43 ],
				} );

				var marker = L.marker( [ lat, lng ], { icon: icon } );

				var popup = document.createElement( 'div' );
				if ( p.thumbnail ) {
					var img = document.createElement( 'img' );
					img.src       = p.thumbnail;
					img.alt       = '';
					img.className = 'athcons-popup-image';
					popup.appendChild( img );
				}
				var strong = document.createElement( 'strong' );
				strong.textContent = p.name;
				popup.appendChild( strong );
				if ( p.url ) {
					var link = document.createElement( 'a' );
					link.href        = p.url;
					link.textContent = 'Learn more →';
					popup.appendChild( link );
				} else if ( p.permissionRequired ) {
					var note = document.createElement( 'span' );
					note.className   = 'athcons-popup-note';
					note.textContent = 'Access by permission only';
					popup.appendChild( note );
				}

				marker.bindPopup( popup );
				marker.addTo( map );

				// Take over click from Leaflet's built-in toggle: otherwise a
				// click on a marker whose popup is already open (from hover)
				// would close it. We want a click to always pin it open.
				marker.off( 'click', marker._openPopup, marker );

				// Open the popup on hover; a click pins it open so it stays
				// after the cursor leaves.
				marker.on( 'mouseover', function () {
					cancelPopupClose();
					if ( ! marker.isPopupOpen() ) {
						popupPinned = false;
						marker.openPopup();
					}
				} );
				marker.on( 'mouseout', schedulePopupClose );
				marker.on( 'click', function () {
					cancelPopupClose();
					// Set the pin *after* opening: openPopup closes any prior
					// popup, whose popupclose handler resets the flag.
					marker.openPopup();
					popupPinned = true;
				} );

				pins.push( { id: p.id, marker: marker, name: p.name } );
			} );

			// Render easement pins from inline JSON.
			var easementsEl = el.querySelector( '.athcons-map-easements' );
			if ( easementsEl ) {
				var easements = JSON.parse( easementsEl.textContent || '[]' );
				easements.forEach( function ( e ) {
					var lat = height - e.y;
					var lng = e.x;

					var icon = L.divIcon( {
						html:        '<svg width="16" height="16" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><circle cx="10" cy="10" r="8.5" class="athcons-pin-circle"/></svg>',
						className:   'athcons-easement-pin',
						iconSize:    [ 16, 16 ],
						iconAnchor:  [ 8, 8 ],
						tooltipAnchor: [ 0, -10 ],
					} );

					var marker = L.marker( [ lat, lng ], { icon: icon } );
					marker.bindTooltip( e.name, {
						permanent:  false,
						direction:  'top',
						className:  'athcons-map-label',
					} );
					marker.addTo( map );
				} );
			}

			// Toggle tooltip permanence based on zoom level.
			function updateTooltips() {
				var permanent = map.getZoom() >= LABEL_ZOOM_THRESHOLD;

				pins.forEach( function ( pin ) {
					pin.marker.unbindTooltip();
					pin.marker.bindTooltip( pin.name, {
						permanent:  permanent,
						direction:  'top',
						offset:     [ 0, -4 ],
						className:  'athcons-map-label',
					} );
					if ( permanent ) {
						pin.marker.openTooltip();
					}
				} );
			}

			map.on( 'zoomend', updateTooltips );
			updateTooltips();

			// Sidebar open/close with a Leaflet control as the re-open trigger.
			var wrapper = el.parentElement;
			var sidebar = wrapper ? wrapper.querySelector( '.athcons-map-sidebar' ) : null;

			if ( sidebar ) {
				// Leaflet control that re-opens the sidebar from inside the map.
				var ExpandControl = L.Control.extend( {
					options: { position: 'topright' },
					onAdd: function () {
						var btn = L.DomUtil.create( 'button', 'athcons-sidebar-expand-btn' );
						btn.setAttribute( 'aria-label', 'Show preserve list' );
						btn.innerHTML = 'Preserves &#8249;';
						L.DomEvent.on( btn, 'click', function ( e ) {
							L.DomEvent.stopPropagation( e );
							openSidebar();
						} );
						return btn;
					},
				} );
				var expandControl = new ExpandControl();

				function openSidebar() {
					sidebar.classList.remove( 'is-collapsed' );
					expandControl.remove();
					setTimeout( function () { map.invalidateSize(); }, 260 );
				}

				function closeSidebar() {
					sidebar.classList.add( 'is-collapsed' );
					expandControl.addTo( map );
					setTimeout( function () { map.invalidateSize(); }, 260 );
				}

				// Collapse button lives in the sidebar header.
				var collapseBtn = document.createElement( 'button' );
				collapseBtn.className = 'athcons-map-sidebar__toggle';
				collapseBtn.setAttribute( 'aria-label', 'Collapse preserve list' );
				collapseBtn.innerHTML =
					'<span>Preserves</span>' +
					'<span aria-hidden="true">&times;</span>';
				sidebar.insertBefore( collapseBtn, sidebar.firstChild );
				collapseBtn.addEventListener( 'click', closeSidebar );

				// On small screens the sidebar covers too much of the map, so
				// start it collapsed and let the user open it on demand.
				if ( window.matchMedia( '(max-width: 600px)' ).matches ) {
					closeSidebar();
				}
			}

			// Wire up sidebar list items.
			var sidebarLinks = wrapper
				? wrapper.querySelectorAll( '.athcons-map-sidebar [data-preserve-id]' )
				: [];

			sidebarLinks.forEach( function ( link ) {
				var id  = parseInt( link.dataset.preserveId, 10 );
				var pin = pins.find( function ( p ) { return p.id === id; } );

				function focusPin( e ) {
					e.preventDefault();
					if ( pin ) {
						map.setView(
							pin.marker.getLatLng(),
							Math.max( map.getZoom(), LABEL_ZOOM_THRESHOLD )
						);
						cancelPopupClose();
						pin.marker.openPopup();
						popupPinned = true;
					}
				}

				link.addEventListener( 'click', focusPin );

				// Permission-required items are role="button" spans; support
				// keyboard activation via Enter/Space.
				link.addEventListener( 'keydown', function ( e ) {
					if ( e.key === 'Enter' || e.key === ' ' ) {
						focusPin( e );
					}
				} );

				link.addEventListener( 'mouseenter', function () {
					if ( pin ) {
						pin.marker.getElement().classList.add( 'is-highlighted' );
						pin.marker.openTooltip();
					}
				} );

				link.addEventListener( 'mouseleave', function () {
					if ( pin ) {
						pin.marker.getElement().classList.remove( 'is-highlighted' );
						if ( map.getZoom() < LABEL_ZOOM_THRESHOLD ) {
							pin.marker.closeTooltip();
						}
					}
				} );
			} );

			// Highlight the active sidebar item and marker when a popup opens/closes.
			map.on( 'popupopen', function ( e ) {
				// Keep a hover-opened popup alive while the cursor is over it,
				// and let it close shortly after the cursor leaves.
				var popupEl = e.popup.getElement();
				if ( popupEl ) {
					popupEl.addEventListener( 'mouseenter', cancelPopupClose );
					popupEl.addEventListener( 'mouseleave', schedulePopupClose );
				}

				var latlng = e.popup.getLatLng();
				sidebarLinks.forEach( function ( l ) { l.classList.remove( 'is-active' ); } );
				pins.forEach( function ( p ) {
					var el = p.marker.getElement();
					if ( el ) { el.classList.remove( 'is-active' ); }
				} );
				var activePin = pins.find( function ( p ) {
					return p.marker.getLatLng().equals( latlng );
				} );
				if ( activePin ) {
					var activeLink = wrapper.querySelector(
						'.athcons-map-sidebar [data-preserve-id="' + activePin.id + '"]'
					);
					if ( activeLink ) { activeLink.classList.add( 'is-active' ); }
					var el = activePin.marker.getElement();
					if ( el ) { el.classList.add( 'is-active' ); }
				}
			} );

			map.on( 'popupclose', function () {
				cancelPopupClose();
				popupPinned = false;
				sidebarLinks.forEach( function ( l ) { l.classList.remove( 'is-active' ); } );
				pins.forEach( function ( p ) {
					var el = p.marker.getElement();
					if ( el ) { el.classList.remove( 'is-active' ); }
				} );
			} );
		} );
	}

	// Use window load so the container has its final painted dimensions.
	window.addEventListener( 'load', initMaps );
} )();
