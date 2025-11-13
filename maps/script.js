// --- Map Initialization ---
// Setting the map view to Central Bengaluru, India
const map = L.map('map').setView([12.97679, 77.59008], 13); 

const GARBAGE_ICON = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});
const TRUCK_ICON = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

// Using OpenStreetMap tiles to show the map of Bangalore
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

// --- Game State and Elements ---
let markers = [];
let routePolyline = null;
const routeListEl = document.getElementById('route-list');
const statusEl = document.getElementById('status');
const calculateBtn = document.getElementById('calculate-btn');

// Start the truck in the center of the current view (simulated depot)
let truckMarker = L.marker(map.getCenter(), { icon: TRUCK_ICON }).addTo(map);

// --- Game Logic ---

// 1. Place Markers (Garbage Piles) on click
map.on('click', function(e) {
    if (markers.length < 10) { // Limit to 10 piles for simplicity
        const newMarker = L.marker(e.latlng, { icon: GARBAGE_ICON, draggable: true }).addTo(map);
        newMarker.bindPopup(`Garbage Pile #${markers.length + 1}`).openPopup();
        markers.push(newMarker);
        
        // Update marker text when dragged
        newMarker.on('dragend', () => newMarker.openPopup());
        
        statusEl.textContent = `Piles placed: ${markers.length}.`;
    } else {
        alert("Max 10 garbage piles placed. Click 'Calculate Route'.");
    }
});

// 2. Nearest Neighbor Routing (TSP Approximation)
function calculateRoute() {
    if (markers.length < 2) {
        statusEl.textContent = "Place at least 2 piles to calculate a route.";
        return;
    }

    // Array of coordinates (lat, lng)
    let unvisited = markers.map(m => m.getLatLng());
    let currentPos = truckMarker.getLatLng();
    let orderedRoute = [];
    
    // Nearest Neighbor Heuristic
    while (unvisited.length > 0) {
        let nearestIndex = -1;
        let minDistance = Infinity;

        // Find the closest unvisited marker to the current position
        for (let i = 0; i < unvisited.length; i++) {
            const distance = currentPos.distanceTo(unvisited[i]);
            if (distance < minDistance) {
                minDistance = distance;
                nearestIndex = i;
            }
        }

        // Move to the nearest point
        currentPos = unvisited[nearestIndex];
        orderedRoute.push(currentPos);
        unvisited.splice(nearestIndex, 1); // Remove the visited pile
    }

    // The final route, starting from the depot (truck)
    const finalRouteCoords = [truckMarker.getLatLng(), ...orderedRoute];
    
    drawRoute(finalRouteCoords);
    simulateCollection(orderedRoute);
}

// 3. Draw the Route on the Map
function drawRoute(coords) {
    // Clear previous route
    if (routePolyline) {
        map.removeLayer(routePolyline);
    }
    
    // Draw the new polyline path
    routePolyline = L.polyline(coords, { color: 'blue', weight: 5, dashArray: '10, 10' }).addTo(map);
    map.fitBounds(routePolyline.getBounds());
}

// 4. Simulate Real-Time Collection
function simulateCollection(route) {
    routeListEl.innerHTML = '';
    const totalPiles = route.length;
    let collectedCount = 0;
    
    // Create list items for the route
    route.forEach((coord, index) => {
        const item = document.createElement('li');
        item.id = `pile-${index}`;
        item.textContent = `Pile #${index + 1} at (${coord.lat.toFixed(4)}, ${coord.lng.toFixed(4)})`;
        routeListEl.appendChild(item);
    });

    statusEl.textContent = `Route planned! Starting collection...`;
    
    const collectionInterval = setInterval(() => {
        if (collectedCount >= totalPiles) {
            clearInterval(collectionInterval);
            statusEl.textContent = "COLLECTION COMPLETE! All garbage collected. Well done!";
            return;
        }

        const nextCoord = route[collectedCount];
        
        // Find the marker object corresponding to the coordinate
        const markerToCollect = markers.find(m => 
            m.getLatLng().lat.toFixed(6) === nextCoord.lat.toFixed(6) && m.getLatLng().lng.toFixed(6) === nextCoord.lng.toFixed(6)
        );
        
        if (markerToCollect) {
            // Update map: move the truck and remove the garbage pile
            truckMarker.setLatLng(nextCoord);
            map.removeLayer(markerToCollect);
            markers = markers.filter(m => m !== markerToCollect);
            
            // Update status
            const listItem = document.getElementById(`pile-${collectedCount}`);
            if (listItem) {
                listItem.classList.add('collected');
                listItem.textContent += ' - COLLECTED!';
            }
            statusEl.textContent = `Collecting Pile ${collectedCount + 1} of ${totalPiles}...`;
            
            collectedCount++;
        }

    }, 2000); // Collect one pile every 2 seconds (the "real-time" interval)
}


// --- Event Listener ---
calculateBtn.addEventListener('click', calculateRoute);