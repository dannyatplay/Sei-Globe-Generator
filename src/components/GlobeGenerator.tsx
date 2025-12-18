import { useState, useRef, useEffect } from 'react';
import { Download, RotateCw } from 'lucide-react';

interface GlobeColors {
  globeOutline: string;
  gridLines: string;
  continentDots: string;
  globeFill: string;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
}

type ContinentFilter = 'all' | 'north-america' | 'south-america' | 'europe' | 'africa' | 'asia' | 'oceania' | 'antarctica';

export function GlobeGenerator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [rotation, setRotation] = useState(60);
  const [tilt, setTilt] = useState(0);
  const [geoData, setGeoData] = useState<any>(null);
  const [continentDots, setContinentDots] = useState<Point3D[]>([]);
  const [maxLines, setMaxLines] = useState(5000);
  const [lineWeight, setLineWeight] = useState(1.5);
  const [outlineWeight, setOutlineWeight] = useState(4);
  const [outlineEnabled, setOutlineEnabled] = useState(true);
  const [viewMode, setViewMode] = useState<'globe' | 'flatMap'>('globe');
  const [continentFilter, setContinentFilter] = useState<ContinentFilter>('all');
  
  // Alternating line weights
  const [alternateLineWeights, setAlternateLineWeights] = useState(false);
  const [thinLineWeight, setThinLineWeight] = useState(1);
  const [thickLineWeight, setThickLineWeight] = useState(7.5);
  
  const [colors, setColors] = useState<GlobeColors>({
    globeOutline: '#d4af37',
    gridLines: '#d4af37',
    continentDots: '#d4af37',
    globeFill: '#ffffff',
  });

  const globeRadius = 800;
  const lineSpacing = 8; // Fixed line spacing
  const lineAngle = 0; // Horizontal lines
  const density = 12000;

  // Load GeoJSON data
  useEffect(() => {
    fetch('https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json')
      .then(res => res.json())
      .then(data => {
        setGeoData(data);
      })
      .catch(err => {
        console.error('Failed to load geo data:', err);
      });
  }, []);

  // Reprocess when density changes
  useEffect(() => {
    if (geoData) {
      processGeoData(geoData);
    }
  }, [geoData, density]);

  const processGeoData = (data: any) => {
    const landRings: number[][][] = [];

    // Extract all polygon rings from GeoJSON
    for (let feature of data.features) {
      if (!feature.geometry) continue;
      
      if (feature.geometry.type === 'Polygon') {
        landRings.push(feature.geometry.coordinates[0]);
      } else if (feature.geometry.type === 'MultiPolygon') {
        for (let poly of feature.geometry.coordinates) {
          landRings.push(poly[0]);
        }
      }
    }

    // Generate Fibonacci sphere points
    const dots: Point3D[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < density; i++) {
      const y = 1 - (i / (density - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;

      // Convert to lat/lon
      const lat = (Math.asin(y) * 180) / Math.PI;
      const lon = (Math.atan2(z, x) * 180) / Math.PI;

      // Check if point is on land
      let onLand = false;
      for (let ring of landRings) {
        if (pointInPolygon({ lat, lon }, ring)) {
          onLand = true;
          break;
        }
      }

      if (onLand) {
        dots.push({
          x: x * globeRadius,
          y: y * globeRadius,
          z: z * globeRadius,
        });
      }
    }

    setContinentDots(dots);
  };

  const pointInPolygon = (pt: { lat: number; lon: number }, ring: number[][]): boolean => {
    const x = pt.lon;
    const y = pt.lat;
    let inside = false;

    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0];
      const yi = ring[i][1];
      const xj = ring[j][0];
      const yj = ring[j][1];

      if (((yi > y) !== (yj > y)) &&
          (x < (xj - xi) * (y - yi) / (yj - yi + 1e-5) + xi)) {
        inside = !inside;
      }
    }

    return inside;
  };

  // Helper function to get continent for a country
  const getContinent = (countryName: string): ContinentFilter => {
    const continentMap: Record<string, ContinentFilter> = {
      // North America
      'Canada': 'north-america', 'United States of America': 'north-america', 'Mexico': 'north-america',
      'Guatemala': 'north-america', 'Belize': 'north-america', 'Honduras': 'north-america',
      'El Salvador': 'north-america', 'Nicaragua': 'north-america', 'Costa Rica': 'north-america',
      'Panama': 'north-america', 'Cuba': 'north-america', 'Jamaica': 'north-america',
      'Haiti': 'north-america', 'Dominican Republic': 'north-america', 'Bahamas': 'north-america',
      'Greenland': 'north-america',
      
      // South America
      'Brazil': 'south-america', 'Argentina': 'south-america', 'Chile': 'south-america',
      'Colombia': 'south-america', 'Peru': 'south-america', 'Venezuela': 'south-america',
      'Ecuador': 'south-america', 'Bolivia': 'south-america', 'Paraguay': 'south-america',
      'Uruguay': 'south-america', 'Guyana': 'south-america', 'Suriname': 'south-america',
      'French Guiana': 'south-america',
      
      // Europe
      'United Kingdom': 'europe', 'France': 'europe', 'Germany': 'europe', 'Italy': 'europe',
      'Spain': 'europe', 'Portugal': 'europe', 'Poland': 'europe', 'Romania': 'europe',
      'Netherlands': 'europe', 'Belgium': 'europe', 'Greece': 'europe', 'Czech Republic': 'europe',
      'Sweden': 'europe', 'Hungary': 'europe', 'Austria': 'europe', 'Switzerland': 'europe',
      'Bulgaria': 'europe', 'Denmark': 'europe', 'Finland': 'europe', 'Slovakia': 'europe',
      'Norway': 'europe', 'Ireland': 'europe', 'Croatia': 'europe', 'Bosnia and Herzegovina': 'europe',
      'Albania': 'europe', 'Lithuania': 'europe', 'Slovenia': 'europe', 'Latvia': 'europe',
      'Estonia': 'europe', 'Macedonia': 'europe', 'Luxembourg': 'europe', 'Montenegro': 'europe',
      'Malta': 'europe', 'Iceland': 'europe', 'Serbia': 'europe', 'Ukraine': 'europe',
      'Belarus': 'europe', 'Moldova': 'europe',
      
      // Africa
      'Nigeria': 'africa', 'Ethiopia': 'africa', 'Egypt': 'africa', 'Congo': 'africa',
      'South Africa': 'africa', 'Tanzania': 'africa', 'Kenya': 'africa', 'Algeria': 'africa',
      'Sudan': 'africa', 'Uganda': 'africa', 'Morocco': 'africa', 'Ghana': 'africa',
      'Mozambique': 'africa', 'Madagascar': 'africa', 'Cameroon': 'africa', 'Angola': 'africa',
      'Niger': 'africa', 'Mali': 'africa', 'Burkina Faso': 'africa', 'Malawi': 'africa',
      'Zambia': 'africa', 'Somalia': 'africa', 'Senegal': 'africa', 'Chad': 'africa',
      'Zimbabwe': 'africa', 'Rwanda': 'africa', 'Tunisia': 'africa', 'Guinea': 'africa',
      'Benin': 'africa', 'Burundi': 'africa', 'South Sudan': 'africa', 'Togo': 'africa',
      'Libya': 'africa', 'Liberia': 'africa', 'Mauritania': 'africa', 'Namibia': 'africa',
      'Botswana': 'africa', 'Lesotho': 'africa', 'Gambia': 'africa', 'Gabon': 'africa',
      'Guinea-Bissau': 'africa', 'Equatorial Guinea': 'africa', 'Mauritius': 'africa',
      'Swaziland': 'africa', 'Djibouti': 'africa', 'Comoros': 'africa', 'Cape Verde': 'africa',
      'Western Sahara': 'africa', 'Central African Republic': 'africa', 
      'Republic of the Congo': 'africa', 'Democratic Republic of the Congo': 'africa',
      'Ivory Coast': 'africa', 'Sierra Leone': 'africa',
      
      // Asia
      'China': 'asia', 'India': 'asia', 'Indonesia': 'asia', 'Pakistan': 'asia',
      'Bangladesh': 'asia', 'Japan': 'asia', 'Philippines': 'asia', 'Vietnam': 'asia',
      'Turkey': 'asia', 'Iran': 'asia', 'Thailand': 'asia', 'Myanmar': 'asia',
      'South Korea': 'asia', 'Iraq': 'asia', 'Afghanistan': 'asia', 'Saudi Arabia': 'asia',
      'Malaysia': 'asia', 'Nepal': 'asia', 'Yemen': 'asia', 'North Korea': 'asia',
      'Sri Lanka': 'asia', 'Syria': 'asia', 'Cambodia': 'asia', 'Jordan': 'asia',
      'Azerbaijan': 'asia', 'Tajikistan': 'asia', 'Israel': 'asia', 'Laos': 'asia',
      'Lebanon': 'asia', 'Kyrgyzstan': 'asia', 'Turkmenistan': 'asia', 'Singapore': 'asia',
      'Oman': 'asia', 'Palestine': 'asia', 'Kuwait': 'asia', 'Georgia': 'asia',
      'Mongolia': 'asia', 'Armenia': 'asia', 'Qatar': 'asia', 'Bahrain': 'asia',
      'East Timor': 'asia', 'Cyprus': 'asia', 'Bhutan': 'asia', 'Maldives': 'asia',
      'Brunei': 'asia', 'United Arab Emirates': 'asia', 'Russia': 'asia', 'Kazakhstan': 'asia',
      'Uzbekistan': 'asia',
      
      // Oceania
      'Australia': 'oceania', 'Papua New Guinea': 'oceania', 'New Zealand': 'oceania',
      'Fiji': 'oceania', 'Solomon Islands': 'oceania', 'Vanuatu': 'oceania',
      'New Caledonia': 'oceania', 'Samoa': 'oceania', 'Micronesia': 'oceania',
      'Tonga': 'oceania', 'Kiribati': 'oceania', 'Palau': 'oceania',
      
      // Antarctica
      'Antarctica': 'antarctica',
    };
    
    return continentMap[countryName] || 'all';
  };

  // Filter features by continent
  const filterFeaturesByContinent = (features: any[]) => {
    if (continentFilter === 'all') return features;
    
    return features.filter(feature => {
      const countryName = feature.properties?.name;
      if (!countryName) return false;
      return getContinent(countryName) === continentFilter;
    });
  };

  const drawFlatMap = () => {
    const canvas = canvasRef.current;
    if (!canvas || !geoData) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const width = canvas.width;
    const height = canvas.height;
    const padding = 100;

    // Draw background
    ctx.fillStyle = colors.globeFill;
    ctx.fillRect(0, 0, width, height);

    // Helper function to convert lat/lon to screen coordinates (equirectangular projection)
    const projectToScreen = (lon: number, lat: number): { x: number, y: number } => {
      // Map longitude from -180 to 180 to 0 to width
      const x = ((lon + 180) / 360) * (width - 2 * padding) + padding;
      // Map latitude from -90 to 90 to height to 0 (inverted Y)
      const y = ((90 - lat) / 180) * (height - 2 * padding) + padding;
      return { x, y };
    };

    // Helper function to convert screen coordinates back to lat/lon
    const screenToLatLon = (x: number, y: number): { lat: number, lon: number } => {
      const lon = ((x - padding) / (width - 2 * padding)) * 360 - 180;
      const lat = 90 - ((y - padding) / (height - 2 * padding)) * 180;
      return { lat, lon };
    };

    // Filter features by continent
    const filteredFeatures = filterFeaturesByContinent(geoData.features);

    // Calculate bounding box for filtered features to center the view
    let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
    
    for (let feature of filteredFeatures) {
      if (!feature.geometry) continue;

      const processCoordsForBounds = (coords: number[][]) => {
        for (let [lon, lat] of coords) {
          minLon = Math.min(minLon, lon);
          maxLon = Math.max(maxLon, lon);
          minLat = Math.min(minLat, lat);
          maxLat = Math.max(maxLat, lat);
        }
      };

      if (feature.geometry.type === 'Polygon') {
        processCoordsForBounds(feature.geometry.coordinates[0]);
      } else if (feature.geometry.type === 'MultiPolygon') {
        for (let poly of feature.geometry.coordinates) {
          processCoordsForBounds(poly[0]);
        }
      }
    }

    // Calculate center and scale
    const centerLon = (minLon + maxLon) / 2;
    const centerLat = (minLat + maxLat) / 2;
    const lonRange = maxLon - minLon;
    const latRange = maxLat - minLat;

    // Add some padding around the bounding box
    const paddingFactor = 1.2;
    
    // Calculate aspect ratio and scale uniformly to maintain proportions
    const availableWidth = width - 2 * padding;
    const availableHeight = height - 2 * padding;
    
    // Determine the scale based on the larger dimension to fit everything
    const scaleX = availableWidth / (lonRange * paddingFactor);
    const scaleY = availableHeight / (latRange * paddingFactor);
    const scale = Math.min(scaleX, scaleY); // Use the smaller scale to fit both dimensions

    // Helper function to convert lat/lon to screen coordinates (centered on filtered continents)
    const projectToScreenCentered = (lon: number, lat: number): { x: number, y: number } => {
      // Normalize relative to the bounding box with uniform scaling
      const x = (lon - centerLon) * scale + width / 2;
      const y = (centerLat - lat) * scale + height / 2;
      return { x, y };
    };

    // Choose the appropriate projection function
    const projectFunc = continentFilter !== 'all' ? projectToScreenCentered : projectToScreen;

    // For lines mode, use Canvas Path2D for efficient hit testing
    const landPaths: Path2D[] = [];

    for (let feature of filteredFeatures) {
      if (!feature.geometry) continue;

      const createPath = (coords: number[][]) => {
        if (coords.length < 3) return null;

        const path = new Path2D();
        let first = true;
        for (let [lon, lat] of coords) {
          const { x, y } = projectFunc(lon, lat);
          if (first) {
            path.moveTo(x, y);
            first = false;
          } else {
            path.lineTo(x, y);
          }
        }
        path.closePath();
        return path;
      };

      if (feature.geometry.type === 'Polygon') {
        const path = createPath(feature.geometry.coordinates[0]);
        if (path) landPaths.push(path);
      } else if (feature.geometry.type === 'MultiPolygon') {
        for (let poly of feature.geometry.coordinates) {
          const path = createPath(poly[0]);
          if (path) landPaths.push(path);
        }
      }
    }

    // Lines mode - draw horizontal hatching that fills continents
    ctx.strokeStyle = colors.continentDots;
    ctx.lineCap = 'butt';

    // Draw straight hatching lines
    const angleRad = (lineAngle * Math.PI) / 180;
    const perpAngle = angleRad + Math.PI / 2;

    // Calculate bounds for hatching
    const diagonal = Math.sqrt(width * width + height * height);
    const numLines = Math.ceil(diagonal / lineSpacing);

    // Draw each hatching line
    let totalSegmentsDrawn = 0;

    for (let i = -numLines; i <= numLines; i++) {
      if (totalSegmentsDrawn >= maxLines) break;

      // Set line weight based on alternating pattern
      if (alternateLineWeights) {
        ctx.lineWidth = i % 2 === 0 ? thinLineWeight : thickLineWeight;
      } else {
        ctx.lineWidth = lineWeight;
      }

      const offset = i * lineSpacing;

      // Calculate line endpoints across entire canvas
      const lineLength = diagonal;
      const centerX = width / 2;
      const centerY = height / 2;
      const centerOffset = {
        x: Math.cos(perpAngle) * offset,
        y: Math.sin(perpAngle) * offset
      };

      const start = {
        x: centerX + centerOffset.x - Math.cos(angleRad) * lineLength,
        y: centerY + centerOffset.y - Math.sin(angleRad) * lineLength
      };

      const end = {
        x: centerX + centerOffset.x + Math.cos(angleRad) * lineLength,
        y: centerY + centerOffset.y + Math.sin(angleRad) * lineLength
      };

      // Sample along the line to find segments that are inside continents
      const samples = 300; // Reduced for performance
      let segments: Array<{ start: { x: number, y: number }, end: { x: number, y: number } }> = [];
      let currentSegment: { start: { x: number, y: number }, end: { x: number, y: number } } | null = null;

      for (let j = 0; j <= samples; j++) {
        const t = j / samples;
        const px = start.x + (end.x - start.x) * t;
        const py = start.y + (end.y - start.y) * t;

        // Check if point is inside any land path using Canvas API
        let isOnLand = false;
        for (let path of landPaths) {
          if (ctx.isPointInPath(path, px, py)) {
            isOnLand = true;
            break;
          }
        }

        if (isOnLand) {
          if (!currentSegment) {
            currentSegment = { start: { x: px, y: py }, end: { x: px, y: py } };
          } else {
            currentSegment.end = { x: px, y: py };
          }
        } else {
          if (currentSegment) {
            // Only add segment if it's long enough (minimum 5px)
            const length = Math.sqrt(
              Math.pow(currentSegment.end.x - currentSegment.start.x, 2) +
              Math.pow(currentSegment.end.y - currentSegment.start.y, 2)
            );
            if (length > 5) {
              segments.push(currentSegment);
            }
            currentSegment = null;
          }
        }
      }

      // Add final segment if exists and long enough
      if (currentSegment) {
        const length = Math.sqrt(
          Math.pow(currentSegment.end.x - currentSegment.start.x, 2) +
          Math.pow(currentSegment.end.y - currentSegment.start.y, 2)
        );
        if (length > 5) {
          segments.push(currentSegment);
        }
      }

      // Draw segments (but respect maxLines limit)
      for (const seg of segments) {
        if (totalSegmentsDrawn >= maxLines) break;
        ctx.beginPath();
        ctx.moveTo(seg.start.x, seg.start.y);
        ctx.lineTo(seg.end.x, seg.end.y);
        ctx.stroke();
        totalSegmentsDrawn++;
      }
    }
  };

  const drawGlobe = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Check if we should draw flat map view
    if (viewMode === 'flatMap') {
      drawFlatMap();
      return;
    }

    // Clear canvas with transparency
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // Convert rotation angles to radians
    const rxRad = (tilt * Math.PI) / 180;
    const ryRad = (rotation * Math.PI) / 180;

    // Draw globe fill
    ctx.fillStyle = colors.globeFill;
    ctx.beginPath();
    ctx.arc(centerX, centerY, globeRadius, 0, Math.PI * 2);
    ctx.fill();
    
    // Create clipping region for globe
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, globeRadius, 0, Math.PI * 2);
    ctx.clip();

    // Draw continent hatching lines
    ctx.strokeStyle = colors.continentDots;
    ctx.fillStyle = colors.continentDots;
    ctx.lineCap = 'butt';
    
    // Rotate and filter visible dots
    const rotatedDots = continentDots.map((dot, index) => {
      let x = dot.x;
      let y = dot.y;
      let z = dot.z;

      // Rotate Y (left-right)
      let x1 = x * Math.cos(ryRad) - z * Math.sin(ryRad);
      let z1 = x * Math.sin(ryRad) + z * Math.cos(ryRad);
      
      // Rotate X (up-down)
      let y2 = y * Math.cos(rxRad) - z1 * Math.sin(rxRad);
      let z2 = y * Math.sin(rxRad) + z1 * Math.cos(rxRad);

      // Calculate wavy position (for dots mode)
      if (styleMode === 'dots' && morphProgress < 1) {
        // Create wavy pattern
        const gridSize = 50; // spacing for wave grid
        const wavyX = (index % 100) * gridSize - 2500; // Spread across horizontal
        const wavyY = Math.floor(index / 100) * gridSize - 1000; // Vertical rows
        
        // Add wave effect based on position
        const waveFreq = 0.003;
        const waveAmp = 400;
        const wavyZ = Math.sin(wavyX * waveFreq) * waveAmp + Math.cos(wavyY * waveFreq * 0.5) * waveAmp * 0.5;
        
        // Lerp between wavy and globe position
        const progress = morphProgress;
        x1 = wavyX * (1 - progress) + x1 * progress;
        y2 = wavyY * (1 - progress) + y2 * progress;
        z2 = wavyZ * (1 - progress) + z2 * progress;
      }

      return { x: x1, y: y2, z: z2 };
    });

    // Filter visible dots and convert to screen coordinates
    // In wavy mode, show all dots, in globe mode only show front-facing
    const visibleDots = rotatedDots
      .filter(dot => morphProgress < 1 || dot.z > 0)
      .map(dot => ({
        x: centerX - dot.x,
        y: centerY - dot.y,
      }));

    // Create spatial grid for fast lookup
    const gridSize = lineSpacing * 2;
    const grid = new Map<string, Array<{x: number, y: number}>>();
    visibleDots.forEach(dot => {
      const gridX = Math.floor(dot.x / gridSize);
      const gridY = Math.floor(dot.y / gridSize);
      const key = `${gridX},${gridY}`;
      if (!grid.has(key)) {
        grid.set(key, []);
      }
      grid.get(key)!.push(dot);
    });

    // Draw straight hatching lines
    const angleRad = (lineAngle * Math.PI) / 180;
    const perpAngle = angleRad + Math.PI / 2;
    
    // Calculate bounds for hatching
    const diagonal = Math.sqrt(canvas.width * canvas.width + canvas.height * canvas.height);
    const numLines = Math.ceil(diagonal / lineSpacing);
    
    // Draw each hatching line (limited by maxLines total segments)
    let totalSegmentsDrawn = 0;
    
    for (let i = -numLines; i <= numLines; i++) {
      if (totalSegmentsDrawn >= maxLines) break;
      
      // Set line weight based on alternating pattern
      if (alternateLineWeights) {
        ctx.lineWidth = i % 2 === 0 ? thinLineWeight : thickLineWeight;
      } else {
        ctx.lineWidth = lineWeight;
      }
      
      const offset = i * lineSpacing;
      
      // Calculate line endpoints across entire canvas
      const lineLength = diagonal;
      const centerOffset = {
        x: Math.cos(perpAngle) * offset,
        y: Math.sin(perpAngle) * offset
      };
      
      const start = {
        x: centerX + centerOffset.x - Math.cos(angleRad) * lineLength,
        y: centerY + centerOffset.y - Math.sin(angleRad) * lineLength
      };
      
      const end = {
        x: centerX + centerOffset.x + Math.cos(angleRad) * lineLength,
        y: centerY + centerOffset.y + Math.sin(angleRad) * lineLength
      };
      
      // Sample along the line to find segments that pass through continents
      const samples = 1000;
      let segments: Array<{start: {x: number, y: number}, end: {x: number, y: number}}> = [];
      let currentSegment: {start: {x: number, y: number}, end: {x: number, y: number}} | null = null;
      
      for (let j = 0; j <= samples; j++) {
        const t = j / samples;
        const px = start.x + (end.x - start.x) * t;
        const py = start.y + (end.y - start.y) * t;
        
        // Check nearby grid cells for dots
        const searchRadius = lineSpacing * 2.5;
        const searchRadiusSq = searchRadius * searchRadius;
        const gridX = Math.floor(px / gridSize);
        const gridY = Math.floor(py / gridSize);
        
        let hasNearbyDot = false;
        // Check 3x3 grid cells around the point
        for (let gx = gridX - 1; gx <= gridX + 1; gx++) {
          for (let gy = gridY - 1; gy <= gridY + 1; gy++) {
            const key = `${gx},${gy}`;
            const cellDots = grid.get(key);
            if (cellDots) {
              for (const dot of cellDots) {
                const dx = dot.x - px;
                const dy = dot.y - py;
                if ((dx * dx + dy * dy) < searchRadiusSq) {
                  hasNearbyDot = true;
                  break;
                }
              }
            }
            if (hasNearbyDot) break;
          }
          if (hasNearbyDot) break;
        }
        
        if (hasNearbyDot) {
          if (!currentSegment) {
            currentSegment = { start: { x: px, y: py }, end: { x: px, y: py } };
          } else {
            currentSegment.end = { x: px, y: py };
          }
        } else {
          if (currentSegment) {
            // Only add segment if it's long enough (minimum 10px)
            const length = Math.sqrt(
              Math.pow(currentSegment.end.x - currentSegment.start.x, 2) + 
              Math.pow(currentSegment.end.y - currentSegment.start.y, 2)
            );
            if (length > 10) {
              segments.push(currentSegment);
            }
            currentSegment = null;
          }
        }
      }
      
      // Add final segment if exists and long enough
      if (currentSegment) {
        const length = Math.sqrt(
          Math.pow(currentSegment.end.x - currentSegment.start.x, 2) + 
          Math.pow(currentSegment.end.y - currentSegment.start.y, 2)
        );
        if (length > 10) {
          segments.push(currentSegment);
        }
      }
      
      // Draw segments (but respect maxLines limit)
      for (const seg of segments) {
        if (totalSegmentsDrawn >= maxLines) break;
        ctx.beginPath();
        ctx.moveTo(seg.start.x, seg.start.y);
        ctx.lineTo(seg.end.x, seg.end.y);
        ctx.stroke();
        totalSegmentsDrawn++;
      }
    }
    
    // Restore context (remove clipping)
    ctx.restore();
    
    // Draw globe outline on top (if enabled)
    if (outlineEnabled) {
      ctx.strokeStyle = colors.globeOutline;
      ctx.lineWidth = outlineWeight;
      ctx.beginPath();
      ctx.arc(centerX, centerY, globeRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  const exportImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create a temporary canvas
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;

    // Copy the current canvas
    tempCtx.drawImage(canvas, 0, 0);

    // Export as PNG
    const filename = viewMode === 'flatMap' ? `flatmap-${Date.now()}.png` : `globe-${Date.now()}.png`;
    tempCanvas.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  const exportSVG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // For flat map view, generate vector SVG
    if (viewMode === 'flatMap' && geoData) {
      const width = canvas.width;
      const height = canvas.height;
      const padding = 100;

      let svg = `<svg width=\"${width}\" height=\"${height}\" xmlns=\"http://www.w3.org/2000/svg\">\\n`;
      
      // Background
      svg += `  <rect width=\"${width}\" height=\"${height}\" fill=\"${colors.globeFill}\"/>\\n`;

      // Helper function to convert lat/lon to screen coordinates
      const projectToScreen = (lon: number, lat: number): { x: number, y: number } => {
        const x = ((lon + 180) / 360) * (width - 2 * padding) + padding;
        const y = ((90 - lat) / 180) * (height - 2 * padding) + padding;
        return { x, y };
      };

      // Helper function to convert screen coordinates back to lat/lon
      const screenToLatLonSVG = (x: number, y: number): { lat: number, lon: number } => {
        const lon = ((x - padding) / (width - 2 * padding)) * 360 - 180;
        const lat = 90 - ((y - padding) / (height - 2 * padding)) * 180;
        return { lat, lon };
      };

      // Filter features by continent
      const filteredFeaturesSVG = filterFeaturesByContinent(geoData.features);

      // If solid mode, draw filled continents
      if (styleMode === 'solid') {
        for (let feature of filteredFeaturesSVG) {
          if (!feature.geometry) continue;

          const drawPolygonSVG = (coords: number[][]) => {
            if (coords.length < 3) return;

            let pathData = '';
            let first = true;
            for (let [lon, lat] of coords) {
              const { x, y } = projectToScreen(lon, lat);
              if (first) {
                pathData += `M ${x} ${y} `;
                first = false;
              } else {
                pathData += `L ${x} ${y} `;
              }
            }
            pathData += 'Z';
            svg += `  <path d=\"${pathData}\" fill=\"${colors.continentDots}\"/>\\n`;
          };

          if (feature.geometry.type === 'Polygon') {
            drawPolygonSVG(feature.geometry.coordinates[0]);
          } else if (feature.geometry.type === 'MultiPolygon') {
            for (let poly of feature.geometry.coordinates) {
              drawPolygonSVG(poly[0]);
            }
          }
        }
      } else {
        // For dots and lines mode, collect all land polygons for point-in-polygon testing
        const landPolygonsSVG: number[][][] = [];

        for (let feature of filteredFeaturesSVG) {
          if (!feature.geometry) continue;

          if (feature.geometry.type === 'Polygon') {
            landPolygonsSVG.push(feature.geometry.coordinates[0]);
          } else if (feature.geometry.type === 'MultiPolygon') {
            for (let poly of feature.geometry.coordinates) {
              landPolygonsSVG.push(poly[0]);
            }
          }
        }

        // If dots mode, draw dots on land
        if (styleMode === 'dots') {
          const dotSpacing = 5;
          for (let x = 0; x < width; x += dotSpacing) {
            for (let y = 0; y < height; y += dotSpacing) {
              const { lat, lon } = screenToLatLonSVG(x, y);
              let onLand = false;
              
              for (let ring of landPolygonsSVG) {
                if (pointInPolygon({ lat, lon }, ring)) {
                  onLand = true;
                  break;
                }
              }
              
              if (onLand) {
                svg += `  <circle cx=\"${x}\" cy=\"${y}\" r=\"${dotSize}\" fill=\"${colors.continentDots}\"/>\\n`;
              }
            }
          }
        } else {
          // Lines mode - draw hatching that fills continents
          const angleRad = (lineAngle * Math.PI) / 180;
          const perpAngle = angleRad + Math.PI / 2;
          const diagonal = Math.sqrt(width * width + height * height);
          const numLines = Math.ceil(diagonal / lineSpacing);
          let totalSegmentsDrawn = 0;

          for (let i = -numLines; i <= numLines; i++) {
            if (totalSegmentsDrawn >= maxLines) break;

            const currentLineWeight = alternateLineWeights 
              ? (i % 2 === 0 ? thinLineWeight : thickLineWeight)
              : lineWeight;

            const offset = i * lineSpacing;
            const lineLength = diagonal;
            const centerX = width / 2;
            const centerY = height / 2;
            const centerOffset = {
              x: Math.cos(perpAngle) * offset,
              y: Math.sin(perpAngle) * offset
            };

            const start = {
              x: centerX + centerOffset.x - Math.cos(angleRad) * lineLength,
              y: centerY + centerOffset.y - Math.sin(angleRad) * lineLength
            };

            const end = {
              x: centerX + centerOffset.x + Math.cos(angleRad) * lineLength,
              y: centerY + centerOffset.y + Math.sin(angleRad) * lineLength
            };

            const samples = 2000;
            let segments: Array<{ start: { x: number, y: number }, end: { x: number, y: number } }> = [];
            let currentSegment: { start: { x: number, y: number }, end: { x: number, y: number } } | null = null;

            for (let j = 0; j <= samples; j++) {
              const t = j / samples;
              const px = start.x + (end.x - start.x) * t;
              const py = start.y + (end.y - start.y) * t;

              // Convert screen position to lat/lon
              const { lat, lon } = screenToLatLonSVG(px, py);
              
              // Check if point is inside any land polygon
              let isOnLand = false;
              for (let ring of landPolygonsSVG) {
                if (pointInPolygon({ lat, lon }, ring)) {
                  isOnLand = true;
                  break;
                }
              }

              if (isOnLand) {
                if (!currentSegment) {
                  currentSegment = { start: { x: px, y: py }, end: { x: px, y: py } };
                } else {
                  currentSegment.end = { x: px, y: py };
                }
              } else {
                if (currentSegment) {
                  const length = Math.sqrt(
                    Math.pow(currentSegment.end.x - currentSegment.start.x, 2) +
                    Math.pow(currentSegment.end.y - currentSegment.start.y, 2)
                  );
                  if (length > 5) {
                    segments.push(currentSegment);
                  }
                  currentSegment = null;
                }
              }
            }

            if (currentSegment) {
              const length = Math.sqrt(
                Math.pow(currentSegment.end.x - currentSegment.start.x, 2) +
                Math.pow(currentSegment.end.y - currentSegment.start.y, 2)
              );
              if (length > 5) {
                segments.push(currentSegment);
              }
            }

            for (const seg of segments) {
              if (totalSegmentsDrawn >= maxLines) break;
              svg += `  <line x1=\"${seg.start.x}\" y1=\"${seg.start.y}\" x2=\"${seg.end.x}\" y2=\"${seg.end.y}\" stroke=\"${colors.continentDots}\" stroke-width=\"${currentLineWeight}\"/>\\n`;
              totalSegmentsDrawn++;
            }
          }
        }
      }

      svg += '</svg>';

      // Download SVG
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `flatmap-${Date.now()}.svg`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // Convert rotation angles to radians
    const rxRad = (tilt * Math.PI) / 180;
    const ryRad = (rotation * Math.PI) / 180;

    // Start building SVG
    let svg = `<svg width="${canvas.width}" height="${canvas.height}" xmlns="http://www.w3.org/2000/svg">\n`;
    
    // Add clip path definition
    svg += `  <defs>\n`;
    svg += `    <clipPath id="globeClip">\n`;
    svg += `      <circle cx="${centerX}" cy="${centerY}" r="${globeRadius}"/>\n`;
    svg += `    </clipPath>\n`;
    svg += `  </defs>\n`;

    // Globe fill
    svg += `  <circle cx="${centerX}" cy="${centerY}" r="${globeRadius}" fill="${colors.globeFill}" stroke="none"/>\n`;
    
    // Start clipped group for hatching lines
    svg += `  <g clip-path="url(#globeClip)">\n`;

    // Rotate and sort continent dots
    const rotatedDots = continentDots.map(dot => {
      let x = dot.x;
      let y = dot.y;
      let z = dot.z;

      // Rotate Y (left-right)
      let x1 = x * Math.cos(ryRad) - z * Math.sin(ryRad);
      let z1 = x * Math.sin(ryRad) + z * Math.cos(ryRad);
      
      // Rotate X (up-down)
      let y2 = y * Math.cos(rxRad) - z1 * Math.sin(rxRad);
      let z2 = y * Math.sin(rxRad) + z1 * Math.cos(rxRad);

      return { x: x1, y: y2, z: z2 };
    });

    // Filter and sort visible dots
    const visibleDots = rotatedDots
      .filter(dot => dot.z > 0)
      .sort((a, b) => a.z - b.z);

    // Create straight hatching lines for SVG
    const angleRad = (lineAngle * Math.PI) / 180;
    const perpAngle = angleRad + Math.PI / 2;
    
    // Convert visible dots to screen coordinates
    const visibleDotsSVG = visibleDots.map(dot => ({
      x: centerX - dot.x,
      y: centerY - dot.y,
    }));
    
    // Create spatial grid for fast lookup in SVG export
    const gridSizeSVG = lineSpacing * 2;
    const gridSVG = new Map<string, Array<{x: number, y: number}>>();
    visibleDotsSVG.forEach(dot => {
      visibleDotsSVG.forEach(dot => {
        svg += `    <circle cx="${dot.x}" cy="${dot.y}" r="${dotSize}" fill="${colors.continentDots}"/>\n`;
      });
      
      // Close clipped group
      svg += `  </g>\n`;
      
      // Globe outline on top (if enabled)
      if (outlineEnabled) {
        svg += `  <circle cx="${centerX}" cy="${centerY}" r="${globeRadius}" fill="none" stroke="${colors.globeOutline}" stroke-width="${outlineWeight}"/>\n`;
      }

      svg += '</svg>';

      // Download SVG
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `globe-${Date.now()}.svg`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    // If solid mode, draw filled continent polygons
    if (styleMode === 'solid' && geoData) {
      // Helper function to interpolate points for smoother curves
      const interpolateCoordsSVG = (coords: number[][]): number[][] => {
        const interpolated: number[][] = [];
        const maxSegmentLength = 2; // degrees - smaller = smoother
        
        for (let i = 0; i < coords.length - 1; i++) {
          const [lon1, lat1] = coords[i];
          const [lon2, lat2] = coords[i + 1];
          
          interpolated.push([lon1, lat1]);
          
          // Calculate distance between points
          const distance = Math.sqrt(
            Math.pow(lon2 - lon1, 2) + Math.pow(lat2 - lat1, 2)
          );
          
          // Add intermediate points if segment is long
          if (distance > maxSegmentLength) {
            const steps = Math.ceil(distance / maxSegmentLength);
            for (let j = 1; j < steps; j++) {
              const t = j / steps;
              interpolated.push([
                lon1 + (lon2 - lon1) * t,
                lat1 + (lat2 - lat1) * t
              ]);
            }
          }
        }
        
        // Add the last point
        interpolated.push(coords[coords.length - 1]);
        return interpolated;
      };
      
      for (let feature of geoData.features) {
        if (!feature.geometry) continue;
        
        const drawPolygonSVG = (coords: number[][]) => {
          // Interpolate for smoother edges
          const smoothCoords = interpolateCoordsSVG(coords);
          const projectedPoints: Array<{x: number, y: number, z: number}> = [];
          
          // Project all points in the polygon
          for (let [lon, lat] of smoothCoords) {
            // Convert lat/lon to 3D sphere coordinates
            const latRad = (lat * Math.PI) / 180;
            const lonRad = (lon * Math.PI) / 180;
            
            let x = Math.cos(latRad) * Math.cos(lonRad) * globeRadius;
            let y = Math.sin(latRad) * globeRadius;
            let z = Math.cos(latRad) * Math.sin(lonRad) * globeRadius;
            
            // Apply rotations
            let x1 = x * Math.cos(ryRad) - z * Math.sin(ryRad);
            let z1 = x * Math.sin(ryRad) + z * Math.cos(ryRad);
            
            let y2 = y * Math.cos(rxRad) - z1 * Math.sin(rxRad);
            let z2 = y * Math.sin(rxRad) + z1 * Math.cos(rxRad);
            
            projectedPoints.push({ x: x1, y: y2, z: z2 });
          }
          
          // Only draw if at least some points are visible
          const visiblePointsSVG = projectedPoints.filter(p => p.z > 0);
          if (visiblePointsSVG.length < 3) return;
          
          // Build path data
          let pathData = '';
          let started = false;
          for (let i = 0; i < projectedPoints.length; i++) {
            const p = projectedPoints[i];
            const screenX = centerX - p.x;
            const screenY = centerY - p.y;
            
            if (p.z > 0) {
              if (!started) {
                pathData += `M ${screenX} ${screenY} `;
                started = true;
              } else {
                pathData += `L ${screenX} ${screenY} `;
              }
            }
          }
          if (pathData) {
            pathData += 'Z';
            svg += `    <path d="${pathData}" fill="${colors.continentDots}"/>\n`;
          }
        };
        
        if (feature.geometry.type === 'Polygon') {
          drawPolygonSVG(feature.geometry.coordinates[0]);
        } else if (feature.geometry.type === 'MultiPolygon') {
          for (let poly of feature.geometry.coordinates) {
            drawPolygonSVG(poly[0]);
          }
        }
      }
      
      // Close clipped group
      svg += `  </g>\n`;
      
      // Globe outline on top (if enabled)
      if (outlineEnabled) {
        svg += `  <circle cx="${centerX}" cy="${centerY}" r="${globeRadius}" fill="none" stroke="${colors.globeOutline}" stroke-width="${outlineWeight}"/>\n`;
      }

      svg += '</svg>';

      // Download SVG
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `globe-${Date.now()}.svg`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    
    // Create spatial grid for fast lookup in SVG export
    const gridSizeSVG = lineSpacing * 2;
    const gridSVG = new Map<string, Array<{x: number, y: number}>>();
    visibleDotsSVG.forEach(dot => {
      const gridX = Math.floor(dot.x / gridSizeSVG);
      const gridY = Math.floor(dot.y / gridSizeSVG);
      const key = `${gridX},${gridY}`;
      if (!gridSVG.has(key)) {
        gridSVG.set(key, []);
      }
      gridSVG.get(key)!.push(dot);
    });
    
    // Calculate bounds for hatching
    const diagonal = Math.sqrt(canvas.width * canvas.width + canvas.height * canvas.height);
    const numLines = Math.ceil(diagonal / lineSpacing);
    
    // Draw each hatching line (limited by maxLines total segments)
    let totalSegmentsDrawnSVG = 0;
    
    for (let i = -numLines; i <= numLines; i++) {
      if (totalSegmentsDrawnSVG >= maxLines) break;
      
      // Determine line weight for this line
      const currentLineWeight = alternateLineWeights 
        ? (i % 2 === 0 ? thinLineWeight : thickLineWeight)
        : lineWeight;
      
      const offset = i * lineSpacing;
      
      // Calculate line endpoints
      const lineLength = diagonal;
      const centerOffset = {
        x: Math.cos(perpAngle) * offset,
        y: Math.sin(perpAngle) * offset
      };
      
      const start = {
        x: centerX + centerOffset.x - Math.cos(angleRad) * lineLength,
        y: centerY + centerOffset.y - Math.sin(angleRad) * lineLength
      };
      
      const end = {
        x: centerX + centerOffset.x + Math.cos(angleRad) * lineLength,
        y: centerY + centerOffset.y + Math.sin(angleRad) * lineLength
      };
      
      // Sample along the line
      const samples = 1000;
      let segments: Array<{start: {x: number, y: number}, end: {x: number, y: number}}> = [];
      let currentSegment: {start: {x: number, y: number}, end: {x: number, y: number}} | null = null;
      
      for (let j = 0; j <= samples; j++) {
        const t = j / samples;
        const px = start.x + (end.x - start.x) * t;
        const py = start.y + (end.y - start.y) * t;
        
        // Check nearby grid cells for dots
        const searchRadius = lineSpacing * 2.5;
        const searchRadiusSq = searchRadius * searchRadius;
        const gridX = Math.floor(px / gridSizeSVG);
        const gridY = Math.floor(py / gridSizeSVG);
        
        let hasNearbyDot = false;
        // Check 3x3 grid cells around the point
        for (let gx = gridX - 1; gx <= gridX + 1; gx++) {
          for (let gy = gridY - 1; gy <= gridY + 1; gy++) {
            const key = `${gx},${gy}`;
            const cellDots = gridSVG.get(key);
            if (cellDots) {
              for (const dot of cellDots) {
                const dx = dot.x - px;
                const dy = dot.y - py;
                if ((dx * dx + dy * dy) < searchRadiusSq) {
                  hasNearbyDot = true;
                  break;
                }
              }
            }
            if (hasNearbyDot) break;
          }
          if (hasNearbyDot) break;
        }
        
        if (hasNearbyDot) {
          if (!currentSegment) {
            currentSegment = { start: { x: px, y: py }, end: { x: px, y: py } };
          } else {
            currentSegment.end = { x: px, y: py };
          }
        } else {
          if (currentSegment) {
            const length = Math.sqrt(
              Math.pow(currentSegment.end.x - currentSegment.start.x, 2) + 
              Math.pow(currentSegment.end.y - currentSegment.start.y, 2)
            );
            if (length > 10) {
              segments.push(currentSegment);
            }
            currentSegment = null;
          }
        }
      }
      
      if (currentSegment) {
        const length = Math.sqrt(
          Math.pow(currentSegment.end.x - currentSegment.start.x, 2) + 
          Math.pow(currentSegment.end.y - currentSegment.start.y, 2)
        );
        if (length > 10) {
          segments.push(currentSegment);
        }
      }
      
      // Draw segments (but respect maxLines limit)
      for (const seg of segments) {
        if (totalSegmentsDrawnSVG >= maxLines) break;
        svg += `    <line x1="${seg.start.x}" y1="${seg.start.y}" x2="${seg.end.x}" y2="${seg.end.y}" stroke="${colors.continentDots}" stroke-width="${currentLineWeight}" stroke-linecap="butt"/>\n`;
        totalSegmentsDrawnSVG++;
      }
    }
    
    // Close clipped group
    svg += `  </g>\n`;
    
    // Globe outline on top (if enabled)
    if (outlineEnabled) {
      svg += `  <circle cx="${centerX}" cy="${centerY}" r="${globeRadius}" fill="none" stroke="${colors.globeOutline}" stroke-width="${outlineWeight}"/>\n`;
    }

    svg += '</svg>';

    // Download SVG
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `globe-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    drawGlobe();
  }, [colors, rotation, tilt, continentDots, lineWeight, maxLines, outlineWeight, outlineEnabled, viewMode, alternateLineWeights, thinLineWeight, thickLineWeight, geoData, continentFilter]);

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl p-8">
        <h1 className="mb-8 text-slate-800">Globe Generator</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Canvas */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl border-2 border-slate-200 p-8 flex items-center justify-center">
              <canvas
                ref={canvasRef}
                width={viewMode === 'flatMap' ? 4000 : 2000}
                height={2000}
                className="max-w-full h-auto"
              />
            </div>

            <div className="mt-6 flex gap-4 flex-wrap">
              <button
                onClick={exportImage}
                className="flex items-center gap-2 px-6 py-3 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors"
              >
                <Download size={20} />
                Export as PNG
              </button>

              <button
                onClick={exportSVG}
                className="flex items-center gap-2 px-6 py-3 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors"
              >
                <Download size={20} />
                Export as SVG
              </button>

              <button
                onClick={() => setRotation(r => r + 30)}
                className="flex items-center gap-2 px-6 py-3 bg-slate-200 text-slate-800 rounded-lg hover:bg-slate-300 transition-colors"
              >
                <RotateCw size={20} />
                Rotate Globe
              </button>
            </div>

            {!geoData && (
              <div className="mt-4 text-slate-500 text-center">
                Loading continent data...
              </div>
            )}
            {geoData && continentDots.length === 0 && (
              <div className="mt-4 text-slate-500 text-center">
                Processing {density.toLocaleString()} points...
              </div>
            )}
            {continentDots.length > 0 && (
              <div className="mt-4 text-slate-500 text-center">
                {continentDots.length.toLocaleString()} continent points
              </div>
            )}
          </div>

          {/* Color Controls */}
          <div className="space-y-6">
            <h2 className="text-slate-800">Color Controls</h2>

            <ColorControl
              label="Globe Fill"
              value={colors.globeFill}
              onChange={(value) => setColors({ ...colors, globeFill: value })}
            />
            
            <ColorControl
              label="Globe Outline"
              value={colors.globeOutline}
              onChange={(value) => setColors({ ...colors, globeOutline: value })}
            />

            <ColorControl
              label="Continent Lines"
              value={colors.continentDots}
              onChange={(value) => setColors({ ...colors, continentDots: value })}
            />

            <div className="pt-4 border-t border-slate-200">
              <button
                onClick={() => {
                  setColors({
                    globeOutline: '#000000',
                    gridLines: '#000000',
                    continentDots: '#000000',
                    globeFill: '#ffffff',
                  });
                  setLineWeight(1.5);
                  setOutlineWeight(4);
                  setOutlineEnabled(true);
                }}
                className="w-full px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors"
              >
                Reset to Black & White
              </button>
            </div>
            
            <div className="pt-4 border-t border-slate-200">
              <label className="block text-slate-700 mb-3">View Mode</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setViewMode('globe')}
                  className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                    viewMode === 'globe'
                      ? 'bg-slate-800 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Globe
                </button>
                <button
                  onClick={() => setViewMode('flatMap')}
                  className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                    viewMode === 'flatMap'
                      ? 'bg-slate-800 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Flat Map
                </button>
              </div>
            </div>

            {viewMode === 'flatMap' && (
              <div className="pt-4 border-t border-slate-200">
                <label className="block text-slate-700 mb-3">Continent Filter</label>
                <select
                  value={continentFilter}
                  onChange={(e) => setContinentFilter(e.target.value as ContinentFilter)}
                  className="w-full px-4 py-2 rounded-lg border-2 border-slate-200 bg-white text-slate-700 focus:border-slate-400 focus:outline-none"
                >
                  <option value="all">All Continents</option>
                  <option value="north-america">North America</option>
                  <option value="south-america">South America</option>
                  <option value="europe">Europe</option>
                  <option value="africa">Africa</option>
                  <option value="asia">Asia</option>
                  <option value="oceania">Oceania</option>
                  <option value="antarctica">Antarctica</option>
                </select>
              </div>
            )}
                
            {viewMode === 'globe' && (
                  <>
                    <div className="pt-4 border-t border-slate-200">
                      <label className="block text-slate-700 mb-2">
                        Outline Weight: {outlineWeight}px
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        step="0.5"
                        value={outlineWeight}
                        onChange={(e) => setOutlineWeight(Number(e.target.value))}
                        className="w-full accent-slate-800"
                      />
                    </div>
                    
                    <div className="pt-4 border-t border-slate-200">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={outlineEnabled}
                          onChange={(e) => setOutlineEnabled(e.target.checked)}
                          className="w-4 h-4 accent-slate-800"
                        />
                        <span className="text-slate-700">Show Globe Outline</span>
                      </label>
                    </div>
                  </>
                )}

            {viewMode === 'globe' && (
              <>
                <div className="pt-4 border-t border-slate-200">
                  <label className="block text-slate-700 mb-2">Rotation (Y-axis)</label>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={rotation}
                    onChange={(e) => setRotation(Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="text-slate-500 mt-1">{rotation}°</div>
                </div>

                <div className="pt-4 border-t border-slate-200">
                  <label className="block text-slate-700 mb-2">Tilt (X-axis)</label>
                  <input
                    type="range"
                    min="-90"
                    max="90"
                    value={tilt}
                    onChange={(e) => setTilt(Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="text-slate-500 mt-1">{tilt}°</div>
                </div>
              </>
            )}
            
            <div className="pt-4 border-t border-slate-200">
              <label className="block text-slate-700 mb-2">Max Lines</label>
              <input
                type="range"
                min="100"
                max="5000"
                step="100"
                value={maxLines}
                onChange={(e) => setMaxLines(Number(e.target.value))}
                className="w-full"
              />
              <div className="text-slate-500 mt-1">{maxLines.toLocaleString()} lines</div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <label className="block text-slate-700 mb-2">Line Weight</label>
              <input
                type="range"
                min="0.5"
                max="5"
                step="0.1"
                value={lineWeight}
                onChange={(e) => setLineWeight(Number(e.target.value))}
                className="w-full"
              />
              <div className="text-slate-500 mt-1">{lineWeight}px</div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={alternateLineWeights}
                  onChange={(e) => setAlternateLineWeights(e.target.checked)}
                  className="w-4 h-4 accent-slate-800"
                />
                <span className="text-slate-700">Alternate Line Weights</span>
              </label>
            </div>

            {alternateLineWeights && (
              <>
                <div className="pt-4 border-t border-slate-200">
                  <label className="block text-slate-700 mb-2">Thin Line Weight</label>
                  <input
                    type="range"
                    min="0.5"
                    max="5"
                    step="0.1"
                    value={thinLineWeight}
                    onChange={(e) => setThinLineWeight(Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="text-slate-500 mt-1">{thinLineWeight}px</div>
                </div>

                <div className="pt-4 border-t border-slate-200">
                  <label className="block text-slate-700 mb-2">Thick Line Weight</label>
                  <input
                    type="range"
                    min="0.5"
                    max="10"
                    step="0.1"
                    value={thickLineWeight}
                    onChange={(e) => setThickLineWeight(Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="text-slate-500 mt-1">{thickLineWeight}px</div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface ColorControlProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function ColorControl({ label, value, onChange }: ColorControlProps) {
  return (
    <div>
      <label className="block text-slate-700 mb-2">{label}</label>
      <div className="flex gap-3">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-16 h-10 rounded border-2 border-slate-200 cursor-pointer"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-3 py-2 border-2 border-slate-200 rounded-lg focus:border-slate-400 focus:outline-none font-mono"
          placeholder="#000000"
        />
      </div>
    </div>
  );
}
