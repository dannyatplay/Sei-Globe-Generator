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

type LineDirection = 'horizontal' | 'diagonal';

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
  const [topographyStrength, setTopographyStrength] = useState(15);
  const [lineDirection, setLineDirection] = useState<LineDirection>('horizontal');
  
  const [colors, setColors] = useState<GlobeColors>({
    globeOutline: '#d4af37',
    gridLines: '#d4af37',
    continentDots: '#d4af37',
    globeFill: '#ffffff',
  });

  const globeRadius = 800;
  const lineSpacing = 8; // Fixed line spacing
  const density = 12000;

  // Simple 2D noise function for topographic effect
  const noise2D = (x: number, y: number): number => {
    // Multi-octave noise for natural terrain
    const octave1 = Math.sin(x * 0.01) * Math.cos(y * 0.01);
    const octave2 = Math.sin(x * 0.03 + 100) * Math.cos(y * 0.03 + 100) * 0.5;
    const octave3 = Math.sin(x * 0.07 + 200) * Math.cos(y * 0.07 + 200) * 0.25;
    const octave4 = Math.sin(x * 0.15 + 300) * Math.cos(y * 0.15 + 300) * 0.125;
    
    return (octave1 + octave2 + octave3 + octave4) / 1.875;
  };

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
        if (isPointInPolygon(lon, lat, ring)) {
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

  const isPointInPolygon = (lon: number, lat: number, ring: number[][]): boolean => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [lon1, lat1] = ring[i];
      const [lon2, lat2] = ring[j];

      if (
        lat1 > lat !== lat2 > lat &&
        lon < ((lon2 - lon1) * (lat - lat1)) / (lat2 - lat1) + lon1
      ) {
        inside = !inside;
      }
    }
    return inside;
  };

  // Filter features by continent
  const filterFeaturesByContinent = (features: any[]) => {
    if (continentFilter === 'all') return features;
    
    const continentMap: {[key: string]: string[]} = {
      'north-america': ['United States of America', 'Canada', 'Mexico', 'Greenland'],
      'south-america': ['Brazil', 'Argentina', 'Chile', 'Colombia', 'Peru', 'Venezuela', 'Ecuador', 'Bolivia', 'Paraguay', 'Uruguay', 'Guyana', 'Suriname', 'French Guiana'],
      'europe': ['United Kingdom', 'France', 'Germany', 'Italy', 'Spain', 'Portugal', 'Norway', 'Sweden', 'Finland', 'Denmark', 'Iceland', 'Ireland', 'Netherlands', 'Belgium', 'Switzerland', 'Austria', 'Poland', 'Czech Republic', 'Hungary', 'Romania', 'Bulgaria', 'Greece', 'Serbia', 'Croatia', 'Bosnia and Herzegovina', 'Albania', 'Macedonia', 'Montenegro', 'Slovenia', 'Slovakia', 'Lithuania', 'Latvia', 'Estonia', 'Belarus', 'Ukraine', 'Moldova'],
      'africa': ['Egypt', 'Libya', 'Algeria', 'Morocco', 'Tunisia', 'Sudan', 'South Sudan', 'Ethiopia', 'Somalia', 'Kenya', 'Tanzania', 'Uganda', 'Rwanda', 'Burundi', 'Democratic Republic of the Congo', 'Republic of the Congo', 'Gabon', 'Cameroon', 'Central African Republic', 'Chad', 'Niger', 'Nigeria', 'Benin', 'Togo', 'Ghana', 'Ivory Coast', 'Burkina Faso', 'Mali', 'Mauritania', 'Senegal', 'Gambia', 'Guinea-Bissau', 'Guinea', 'Sierra Leone', 'Liberia', 'Angola', 'Zambia', 'Zimbabwe', 'Mozambique', 'Madagascar', 'Malawi', 'Botswana', 'Namibia', 'South Africa', 'Lesotho', 'Swaziland'],
      'asia': ['Russia', 'China', 'India', 'Kazakhstan', 'Mongolia', 'Japan', 'South Korea', 'North Korea', 'Vietnam', 'Thailand', 'Myanmar', 'Laos', 'Cambodia', 'Malaysia', 'Indonesia', 'Philippines', 'Bangladesh', 'Pakistan', 'Afghanistan', 'Iran', 'Iraq', 'Turkey', 'Saudi Arabia', 'Yemen', 'Oman', 'United Arab Emirates', 'Qatar', 'Kuwait', 'Jordan', 'Syria', 'Lebanon', 'Israel', 'Palestine', 'Uzbekistan', 'Turkmenistan', 'Tajikistan', 'Kyrgyzstan', 'Nepal', 'Bhutan', 'Sri Lanka', 'Armenia', 'Azerbaijan', 'Georgia'],
      'oceania': ['Australia', 'New Zealand', 'Papua New Guinea', 'Fiji', 'Solomon Islands', 'Vanuatu', 'New Caledonia'],
      'antarctica': ['Antarctica']
    };
    
    const allowedCountries = continentMap[continentFilter] || [];
    return features.filter(f => allowedCountries.some(country => 
      f.properties && f.properties.name && f.properties.name.includes(country)
    ));
  };

  const drawGlobe = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Fill with globe fill color
    ctx.fillStyle = colors.globeFill;
    ctx.fillRect(0, 0, width, height);

    if (viewMode === 'flatMap') {
      // Flat map projection mode with proper 2:1 aspect ratio
      if (!geoData) return;

      const filteredFeatures = filterFeaturesByContinent(geoData.features);

      // Calculate proper dimensions for 2:1 aspect ratio equirectangular projection
      const mapWidth = width * 0.9; // 90% of canvas width
      const mapHeight = mapWidth / 2; // 2:1 aspect ratio
      const mapOffsetX = (width - mapWidth) / 2;
      const mapOffsetY = (height - mapHeight) / 2;

      // Project coordinates to equirectangular projection
      const projectToScreen = (lon: number, lat: number) => {
        const x = mapOffsetX + ((lon + 180) / 360) * mapWidth;
        const y = mapOffsetY + ((90 - lat) / 180) * mapHeight;
        return { x, y };
      };

      // Project coordinates centered on selected continents
      const projectToScreenCentered = (lon: number, lat: number) => {
        let centerLon = 0;
        let centerLat = 0;

        if (continentFilter === 'north-america') {
          centerLon = -100;
          centerLat = 45;
        } else if (continentFilter === 'south-america') {
          centerLon = -60;
          centerLat = -15;
        } else if (continentFilter === 'europe') {
          centerLon = 15;
          centerLat = 50;
        } else if (continentFilter === 'africa') {
          centerLon = 20;
          centerLat = 0;
        } else if (continentFilter === 'asia') {
          centerLon = 90;
          centerLat = 30;
        } else if (continentFilter === 'oceania') {
          centerLon = 135;
          centerLat = -25;
        } else if (continentFilter === 'antarctica') {
          centerLon = 0;
          centerLat = -80;
        }

        const x = mapOffsetX + ((lon - centerLon + 180) % 360) / 360 * mapWidth;
        const y = mapOffsetY + ((90 - lat) / 180) * mapHeight;
        return { x, y };
      };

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

      // Draw horizontal hatching lines across the map area only
      const numLines = Math.ceil(mapHeight / lineSpacing);

      // Draw each hatching line
      let totalSegmentsDrawn = 0;

      if (lineDirection === 'horizontal') {
        for (let i = 0; i <= numLines; i++) {
          if (totalSegmentsDrawn >= maxLines) break;

          const y = mapOffsetY + i * lineSpacing;
          ctx.lineWidth = lineWeight;

          // Line goes across the entire map width
          const start = { x: mapOffsetX, y: y };
          const end = { x: mapOffsetX + mapWidth, y: y };

          // Sample along the line to find segments that pass through continents
          const samples = 1000;
          let segments: Array<{ start: { x: number, y: number }, end: { x: number, y: number } }> = [];
          let currentSegment: { start: { x: number, y: number }, end: { x: number, y: number } } | null = null;

          for (let j = 0; j <= samples; j++) {
            const t = j / samples;
            const px = start.x + (end.x - start.x) * t;
            const py = y;

            // Check if point is on land
            let onLand = false;
            for (let path of landPaths) {
              if (ctx.isPointInPath(path, px, py)) {
                onLand = true;
                break;
              }
            }

            if (onLand) {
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
            
            // Apply topography to the flat map segment
            ctx.beginPath();
            
            // Sample points along the segment and apply displacement
            const segmentLength = Math.sqrt(
              Math.pow(seg.end.x - seg.start.x, 2) +
              Math.pow(seg.end.y - seg.start.y, 2)
            );
            const numSamplePoints = Math.ceil(segmentLength / 5); // Sample every 5 pixels
            
            for (let k = 0; k <= numSamplePoints; k++) {
              const t = k / numSamplePoints;
              const px = seg.start.x + (seg.end.x - seg.start.x) * t;
              const py = seg.start.y + (seg.end.y - seg.start.y) * t;
              
              // Apply topographic displacement
              const displacement = noise2D(px, py) * topographyStrength;
              const displacedY = py + displacement;
              
              if (k === 0) {
                ctx.moveTo(px, displacedY);
              } else {
                ctx.lineTo(px, displacedY);
              }
            }
            
            ctx.stroke();
            totalSegmentsDrawn++;
          }
        }
      } else if (lineDirection === 'diagonal') {
        // Draw diagonal lines at 45-degree angle (or classic engraving angle)
        const diagonalAngle = 45; // degrees
        const angleRad = (diagonalAngle * Math.PI) / 180;
        
        // Calculate how many diagonal lines we need to cover the map area
        const maxDimension = Math.max(mapWidth, mapHeight);
        const numDiagonals = Math.ceil((mapWidth + mapHeight) / lineSpacing);
        
        for (let i = -numDiagonals; i <= numDiagonals; i++) {
          if (totalSegmentsDrawn >= maxLines) break;
          
          ctx.lineWidth = lineWeight;
          
          // Calculate diagonal line offset
          const offset = i * lineSpacing;
          
          // Draw diagonal from top-left to bottom-right
          // Line equation: y - mapOffsetY = tan(angle) * (x - mapOffsetX) + offset
          // For 45 degrees: y = x - mapOffsetX + mapOffsetY + offset
          
          const samples = 2000;
          let segments: Array<{ start: { x: number, y: number }, end: { x: number, y: number } }> = [];
          let currentSegment: { start: { x: number, y: number }, end: { x: number, y: number } } | null = null;
          
          for (let j = 0; j <= samples; j++) {
            const t = j / samples;
            const x = mapOffsetX + (mapWidth * t);
            const y = (x - mapOffsetX) * Math.tan(angleRad) + mapOffsetY + offset;
            
            // Check if point is within map bounds
            if (y >= mapOffsetY && y <= mapOffsetY + mapHeight && 
                x >= mapOffsetX && x <= mapOffsetX + mapWidth) {
              
              // Check if point is on land
              let onLand = false;
              for (let path of landPaths) {
                if (ctx.isPointInPath(path, x, y)) {
                  onLand = true;
                  break;
                }
              }
              
              if (onLand) {
                if (!currentSegment) {
                  currentSegment = { start: { x, y }, end: { x, y } };
                } else {
                  currentSegment.end = { x, y };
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
            } else {
              // Outside map bounds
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
          
          // Draw any remaining segment
          if (currentSegment) {
            const length = Math.sqrt(
              Math.pow(currentSegment.end.x - currentSegment.start.x, 2) +
              Math.pow(currentSegment.end.y - currentSegment.start.y, 2)
            );
            if (length > 5) {
              segments.push(currentSegment);
            }
          }
          
          // Draw all segments for this diagonal line (no topography for diagonal)
          for (const seg of segments) {
            if (totalSegmentsDrawn >= maxLines) break;
            
            ctx.beginPath();
            ctx.moveTo(seg.start.x, seg.start.y);
            ctx.lineTo(seg.end.x, seg.end.y);
            ctx.stroke();
            totalSegmentsDrawn++;
          }
        }
      }

      return;
    }

    // Globe view mode
    if (!continentDots.length) return;

    // Convert rotation angles to radians
    const rxRad = (tilt * Math.PI) / 180;
    const ryRad = (rotation * Math.PI) / 180;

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
      .sort((a, b) => a.z - b.z)
      .map(dot => ({
        x: centerX - dot.x,
        y: centerY - dot.y,
      }));

    // Draw globe fill circle
    ctx.fillStyle = colors.globeFill;
    ctx.beginPath();
    ctx.arc(centerX, centerY, globeRadius, 0, Math.PI * 2);
    ctx.fill();

    // Clip to globe circle for hatching
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, globeRadius, 0, Math.PI * 2);
    ctx.clip();

    // Create spatial grid for fast lookup
    const gridSize = lineSpacing * 2;
    const grid = new Map<string, Array<{ x: number, y: number }>>();
    visibleDots.forEach(dot => {
      const gridX = Math.floor(dot.x / gridSize);
      const gridY = Math.floor(dot.y / gridSize);
      const key = `${gridX},${gridY}`;
      if (!grid.has(key)) {
        grid.set(key, []);
      }
      grid.get(key)!.push(dot);
    });

    // Draw curved horizontal latitude lines on the globe
    ctx.strokeStyle = colors.continentDots;

    // Generate latitude circles from top to bottom of the globe
    const numLatitudes = Math.ceil((globeRadius * 2) / lineSpacing);
    let totalSegmentsDrawn = 0;

    if (lineDirection === 'horizontal' || lineDirection === 'both') {
      for (let i = 0; i <= numLatitudes; i++) {
        if (totalSegmentsDrawn >= maxLines) break;

        ctx.lineWidth = lineWeight;

        // Calculate Y position on the sphere (-globeRadius to +globeRadius)
        const yPos = -globeRadius + (i * lineSpacing);
        
        // Skip if outside sphere
        if (Math.abs(yPos) > globeRadius) continue;

        // Calculate the radius of the circle at this latitude
        const circleRadius = Math.sqrt(globeRadius * globeRadius - yPos * yPos);

        // Generate points around this latitude circle with higher resolution for smooth curves
        const numPoints = 720; // Increased for smoother curves
        const circlePoints: Array<{ x: number, y: number, z: number, hasLand: boolean }> = [];

        for (let angle = 0; angle <= numPoints; angle++) {
          const theta = (angle / numPoints) * Math.PI * 2;
          
          // Position on the sphere before rotation
          const x3d = Math.cos(theta) * circleRadius;
          const y3d = yPos;
          const z3d = Math.sin(theta) * circleRadius;

          // Apply rotations
          // Rotate Y (left-right)
          const x1 = x3d * Math.cos(ryRad) - z3d * Math.sin(ryRad);
          const z1 = x3d * Math.sin(ryRad) + z3d * Math.cos(ryRad);
          
          // Rotate X (up-down)
          const y2 = y3d * Math.cos(rxRad) - z1 * Math.sin(rxRad);
          const z2 = y3d * Math.sin(rxRad) + z1 * Math.cos(rxRad);

          // Only process if point is visible (z > 0)
          if (z2 > 0) {
            const screenX = centerX - x1;
            const screenY = centerY - y2;

            // Check if this point is near land
            const searchRadius = lineSpacing * 2.5;
            const searchRadiusSq = searchRadius * searchRadius;
            const gridX = Math.floor(screenX / gridSize);
            const gridY = Math.floor(screenY / gridSize);

            let hasNearbyDot = false;
            for (let gx = gridX - 1; gx <= gridX + 1; gx++) {
              for (let gy = gridY - 1; gy <= gridY + 1; gy++) {
                const key = `${gx},${gy}`;
                const cellDots = grid.get(key);
                if (cellDots) {
                  for (const dot of cellDots) {
                    const dx = dot.x - screenX;
                    const dy = dot.y - screenY;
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

            circlePoints.push({ x: screenX, y: screenY, z: z2, hasLand: hasNearbyDot });
          }
        }

        // Draw continuous segments where there's land using smooth curves
        let currentSegment: Array<{ x: number, y: number }> = [];
        
        for (let idx = 0; idx < circlePoints.length; idx++) {
          const point = circlePoints[idx];
          
          if (point.hasLand) {
            // Apply topographic displacement
            const displacement = noise2D(point.x, point.y) * topographyStrength;
            const newPoint = { x: point.x, y: point.y + displacement };
            
            // Check if this point is too far from the previous one (discontinuity)
            if (currentSegment.length > 0) {
              const lastPoint = currentSegment[currentSegment.length - 1];
              const distance = Math.sqrt(
                Math.pow(newPoint.x - lastPoint.x, 2) + 
                Math.pow(newPoint.y - lastPoint.y, 2)
              );
              
              // If distance is too large, it's a discontinuity - draw current segment and start new one
              if (distance > lineSpacing * 3) {
                if (currentSegment.length > 5) {
                  // Draw this segment as a smooth curve
                  ctx.beginPath();
                  ctx.moveTo(currentSegment[0].x, currentSegment[0].y);
                  
                  for (let j = 1; j < currentSegment.length - 2; j += 2) {
                    const xc = (currentSegment[j].x + currentSegment[j + 1].x) / 2;
                    const yc = (currentSegment[j].y + currentSegment[j + 1].y) / 2;
                    ctx.quadraticCurveTo(currentSegment[j].x, currentSegment[j].y, xc, yc);
                  }
                  
                  if (currentSegment.length > 2) {
                    const lastIdx = currentSegment.length - 1;
                    ctx.quadraticCurveTo(
                      currentSegment[lastIdx - 1].x,
                      currentSegment[lastIdx - 1].y,
                      currentSegment[lastIdx].x,
                      currentSegment[lastIdx].y
                    );
                  }
                  
                  ctx.stroke();
                  totalSegmentsDrawn++;
                }
                currentSegment = [];
              }
            }
            
            currentSegment.push(newPoint);
          } else {
            if (currentSegment.length > 5) {
              // Draw this segment as a smooth curve using quadratic curves
              ctx.beginPath();
              ctx.moveTo(currentSegment[0].x, currentSegment[0].y);
              
              // Use quadratic curves for smoother lines
              for (let j = 1; j < currentSegment.length - 2; j += 2) {
                const xc = (currentSegment[j].x + currentSegment[j + 1].x) / 2;
                const yc = (currentSegment[j].y + currentSegment[j + 1].y) / 2;
                ctx.quadraticCurveTo(currentSegment[j].x, currentSegment[j].y, xc, yc);
              }
              
              // Handle remaining points
              if (currentSegment.length > 2) {
                const lastIdx = currentSegment.length - 1;
                ctx.quadraticCurveTo(
                  currentSegment[lastIdx - 1].x,
                  currentSegment[lastIdx - 1].y,
                  currentSegment[lastIdx].x,
                  currentSegment[lastIdx].y
                );
              }
              
              ctx.stroke();
              totalSegmentsDrawn++;
            }
            currentSegment = [];
            if (totalSegmentsDrawn >= maxLines) break;
          }
        }

        // Draw final segment if exists
        if (currentSegment.length > 5 && totalSegmentsDrawn < maxLines) {
          ctx.beginPath();
          ctx.moveTo(currentSegment[0].x, currentSegment[0].y);
          
          // Use quadratic curves for smoother lines
          for (let j = 1; j < currentSegment.length - 2; j += 2) {
            const xc = (currentSegment[j].x + currentSegment[j + 1].x) / 2;
            const yc = (currentSegment[j].y + currentSegment[j + 1].y) / 2;
            ctx.quadraticCurveTo(currentSegment[j].x, currentSegment[j].y, xc, yc);
          }
          
          // Handle remaining points
          if (currentSegment.length > 2) {
            const lastIdx = currentSegment.length - 1;
            ctx.quadraticCurveTo(
              currentSegment[lastIdx - 1].x,
              currentSegment[lastIdx - 1].y,
              currentSegment[lastIdx].x,
              currentSegment[lastIdx].y
            );
          }
          
          ctx.stroke();
          totalSegmentsDrawn++;
        }
      }
    }

    // Draw diagonal lines (no topography, straight lines)
    if (lineDirection === 'diagonal') {
      // Draw diagonal lines across the globe bounds
      const globeBounds = globeRadius * 2;
      const numDiagonals = Math.ceil((globeBounds * 1.5) / lineSpacing);
      
      for (let i = -numDiagonals; i <= numDiagonals; i++) {
        if (totalSegmentsDrawn >= maxLines) break;
        
        ctx.lineWidth = lineWeight;
        
        // Calculate diagonal line from top-left to bottom-right
        const offset = i * lineSpacing;
        
        // Line parameters: y = x + offset
        // Find intersection with globe circle and draw segments on land
        const segments: Array<{ x: number, y: number }> = [];
        
        // Sample along the diagonal
        const samples = 2000;
        for (let s = 0; s <= samples; s++) {
          const t = s / samples;
          const x = centerX - globeRadius + (globeBounds * t);
          const y = (x - centerX) + offset + centerY;
          
          // Check if point is within globe circle
          const dx = x - centerX;
          const dy = y - centerY;
          const distFromCenter = Math.sqrt(dx * dx + dy * dy);
          
          if (distFromCenter <= globeRadius) {
            // Check if point is near land
            const searchRadius = lineSpacing * 2.5;
            const searchRadiusSq = searchRadius * searchRadius;
            const gridX = Math.floor(x / gridSize);
            const gridY = Math.floor(y / gridSize);

            let hasNearbyDot = false;
            for (let gx = gridX - 1; gx <= gridX + 1; gx++) {
              for (let gy = gridY - 1; gy <= gridY + 1; gy++) {
                const key = `${gx},${gy}`;
                const cellDots = grid.get(key);
                if (cellDots) {
                  for (const dot of cellDots) {
                    const dotDx = dot.x - x;
                    const dotDy = dot.y - y;
                    if ((dotDx * dotDx + dotDy * dotDy) < searchRadiusSq) {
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
              segments.push({ x, y });
            } else {
              // End of segment, draw it
              if (segments.length > 10) {
                ctx.beginPath();
                ctx.moveTo(segments[0].x, segments[0].y);
                for (let j = 1; j < segments.length; j++) {
                  ctx.lineTo(segments[j].x, segments[j].y);
                }
                ctx.stroke();
                totalSegmentsDrawn++;
              }
              segments.length = 0;
            }
          } else {
            // Outside globe, draw accumulated segment
            if (segments.length > 10) {
              ctx.beginPath();
              ctx.moveTo(segments[0].x, segments[0].y);
              for (let j = 1; j < segments.length; j++) {
                ctx.lineTo(segments[j].x, segments[j].y);
              }
              ctx.stroke();
              totalSegmentsDrawn++;
            }
            segments.length = 0;
          }
        }
        
        // Draw any remaining segment
        if (segments.length > 10 && totalSegmentsDrawn < maxLines) {
          ctx.beginPath();
          ctx.moveTo(segments[0].x, segments[0].y);
          for (let j = 1; j < segments.length; j++) {
            ctx.lineTo(segments[j].x, segments[j].y);
          }
          ctx.stroke();
          totalSegmentsDrawn++;
        }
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

  const exportSVG = () => {
    alert('SVG export temporarily disabled while updating the feature');
  };

  const exportHighResPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create temporary high-res canvas
    const tempCanvas = document.createElement('canvas');
    const scale = 3; // 3x resolution
    tempCanvas.width = canvas.width * scale;
    tempCanvas.height = canvas.height * scale;

    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;

    // Scale context
    tempCtx.scale(scale, scale);

    // Temporarily swap canvas reference
    const originalCanvas = canvasRef.current;
    (canvasRef as any).current = tempCanvas;

    // Draw at high resolution
    drawGlobe();

    // Restore original canvas
    (canvasRef as any).current = originalCanvas;

    // Export high-res PNG
    tempCanvas.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `globe-highres-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);

      // Redraw at normal resolution
      drawGlobe();
    }, 'image/png');
  };

  useEffect(() => {
    drawGlobe();
  }, [colors, rotation, tilt, continentDots, lineWeight, maxLines, outlineWeight, outlineEnabled, viewMode, geoData, continentFilter, topographyStrength, lineDirection]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8" ref={containerRef}>
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-slate-900 mb-2">Globe Generator</h1>
          <p className="text-slate-600">Create custom globe visualizations with horizontal hatching lines</p>
        </div>

        <div className="flex gap-8">
          {/* Canvas */}
          <div className="flex-1 bg-white rounded-xl shadow-lg p-6">
            <div className="flex justify-center items-center">
              <canvas
                ref={canvasRef}
                width={2000}
                height={2000}
                className="max-w-full h-auto border border-slate-200 rounded-lg"
                style={{ width: '100%', height: 'auto' }}
              />
            </div>

            {/* Export Buttons */}
            <div className="flex gap-4 mt-6 justify-center flex-wrap">
              <button
                onClick={exportHighResPNG}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Download className="w-5 h-5" />
                Export PNG (High-Res)
              </button>
              <button
                onClick={exportSVG}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Download className="w-5 h-5" />
                Export SVG (Vector)
              </button>
            </div>
          </div>

          {/* Controls */}
          <div className="w-80 space-y-6">
            {/* View Mode Toggle */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-slate-900 mb-4">View Mode</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setViewMode('globe')}
                  className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                    viewMode === 'globe'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  3D Globe
                </button>
                <button
                  onClick={() => setViewMode('flatMap')}
                  className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                    viewMode === 'flatMap'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Flat Map
                </button>
              </div>
            </div>

            {/* Continent Filter */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-slate-900 mb-4">Continent Filter</h3>
              <select
                value={continentFilter}
                onChange={(e) => setContinentFilter(e.target.value as ContinentFilter)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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

            {viewMode === 'globe' && (
              <>
                {/* Rotation Controls */}
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <h3 className="text-slate-900 mb-4">3D Rotation</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-slate-700 mb-2">
                        Y-Axis Rotation: {rotation}°
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="360"
                        value={rotation}
                        onChange={(e) => setRotation(Number(e.target.value))}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 mb-2">
                        X-Axis Tilt: {tilt}°
                      </label>
                      <input
                        type="range"
                        min="-90"
                        max="90"
                        value={tilt}
                        onChange={(e) => setTilt(Number(e.target.value))}
                        className="w-full"
                      />
                    </div>

                    <button
                      onClick={() => {
                        setRotation(60);
                        setTilt(0);
                      }}
                      className="flex items-center justify-center gap-2 w-full px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                    >
                      <RotateCw className="w-4 h-4" />
                      Reset Rotation
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Line Settings */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-slate-900 mb-4">Line Settings</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-slate-700 mb-2">
                    Line Weight: {lineWeight}px
                  </label>
                  <input
                    type="range"
                    min="0.5"
                    max="10"
                    step="0.5"
                    value={lineWeight}
                    onChange={(e) => setLineWeight(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-2">
                    Max Lines: {maxLines}
                  </label>
                  <input
                    type="range"
                    min="100"
                    max="10000"
                    step="100"
                    value={maxLines}
                    onChange={(e) => setMaxLines(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-2">
                    Topography Strength: {topographyStrength}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="50"
                    step="1"
                    value={topographyStrength}
                    onChange={(e) => setTopographyStrength(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-2">Line Direction</label>
                  <select
                    value={lineDirection}
                    onChange={(e) => setLineDirection(e.target.value as LineDirection)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="horizontal">Horizontal Only</option>
                    <option value="diagonal">Diagonal Only</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Outline Settings */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-slate-900 mb-4">Globe Outline</h3>
              
              <div className="space-y-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={outlineEnabled}
                    onChange={(e) => setOutlineEnabled(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span className="text-slate-700">Show Outline</span>
                </label>

                {outlineEnabled && (
                  <div>
                    <label className="block text-slate-700 mb-2">
                      Outline Weight: {outlineWeight}px
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="20"
                      value={outlineWeight}
                      onChange={(e) => setOutlineWeight(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Color Settings */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-slate-900 mb-4">Colors</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-slate-700 mb-2">Globe Fill</label>
                  <input
                    type="color"
                    value={colors.globeFill}
                    onChange={(e) => setColors({ ...colors, globeFill: e.target.value })}
                    className="w-full h-10 rounded cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-2">Lines Color</label>
                  <input
                    type="color"
                    value={colors.continentDots}
                    onChange={(e) => setColors({ ...colors, continentDots: e.target.value })}
                    className="w-full h-10 rounded cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-2">Outline Color</label>
                  <input
                    type="color"
                    value={colors.globeOutline}
                    onChange={(e) => setColors({ ...colors, globeOutline: e.target.value })}
                    className="w-full h-10 rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}