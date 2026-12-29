const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const outputDir = path.join(__dirname, '..', 'public', 'images', '3d');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// High-fidelity 3D Gold & Obsidian Piece SVGs with realistic specular lighting and gradients
const pieces = {
  '3d-king': `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <!-- 3D Gold Gradient for King Body -->
    <linearGradient id="gold3d" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#fff8d6" />
      <stop offset="25%" stop-color="#f59e0b" />
      <stop offset="50%" stop-color="#d97706" />
      <stop offset="75%" stop-color="#92400e" />
      <stop offset="100%" stop-color="#451a03" />
    </linearGradient>
    <linearGradient id="specularGlow" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.8" />
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.1" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0.5" />
    </linearGradient>
    <radialGradient id="royalGlow" cx="50%" cy="40%" r="50%">
      <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.6" />
      <stop offset="60%" stop-color="#d97706" stop-opacity="0.2" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>
    <filter id="dropShadow" x="-20%" y="-20%" width="150%" height="150%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#000000" flood-opacity="0.6" />
    </filter>
  </defs>

  <!-- Ambient Shadow Base -->
  <ellipse cx="256" cy="460" rx="140" ry="24" fill="#000000" opacity="0.45" filter="blur(10px)" />

  <g filter="url(#dropShadow)">
    <!-- Base Plinth -->
    <path d="M140 440 C140 420 180 415 256 415 C332 415 372 420 372 440 C372 455 332 462 256 462 C180 462 140 455 140 440 Z" fill="url(#gold3d)" />
    <path d="M155 422 C165 408 200 400 256 400 C312 400 347 408 357 422 C345 427 305 432 256 432 C207 432 167 427 155 422 Z" fill="#fde68a" opacity="0.8" />

    <!-- Lower Ring Base -->
    <path d="M170 402 C170 388 200 382 256 382 C312 382 342 388 342 402 L332 418 C305 422 280 424 256 424 C232 424 207 422 180 418 Z" fill="url(#gold3d)" />

    <!-- Stem Column with 3D curves -->
    <path d="M195 385 C190 320 205 280 215 230 C220 205 225 185 220 170 C235 168 277 168 292 170 C287 185 292 205 297 230 C307 280 322 320 317 385 Z" fill="url(#gold3d)" />

    <!-- Left Specular Light Ribbon on Stem -->
    <path d="M208 380 C204 325 216 285 226 235 C230 212 233 192 230 174 C237 173 245 173 250 174 C246 195 240 220 234 250 C226 295 220 340 224 380 Z" fill="#ffffff" opacity="0.45" />

    <!-- Middle Collar Ring -->
    <ellipse cx="256" cy="170" rx="55" ry="14" fill="url(#gold3d)" />
    <ellipse cx="256" cy="168" rx="50" ry="11" fill="#fffbeb" opacity="0.7" />

    <!-- King's Crown Cupola -->
    <path d="M200 168 C195 120 220 100 256 95 C292 100 317 120 312 168 C290 174 270 176 256 176 C242 176 222 174 200 168 Z" fill="url(#gold3d)" />
    
    <!-- Crown Petals / Jewels -->
    <circle cx="215" cy="115" r="9" fill="#fde68a" />
    <circle cx="256" cy="98" r="11" fill="#fffbeb" />
    <circle cx="297" cy="115" r="9" fill="#fde68a" />

    <!-- Cross Base -->
    <rect x="246" y="70" width="20" height="30" rx="3" fill="url(#gold3d)" />

    <!-- Sovereign Cross Finial -->
    <path d="M251 40 L261 40 L261 52 L275 52 L275 62 L261 62 L261 80 L251 80 L251 62 L237 62 L237 52 L251 52 Z" fill="#ffffff" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.4))" />
    <path d="M253 42 L259 42 L259 54 L273 54 L273 60 L259 60 L259 78 L253 78 L253 60 L239 60 L239 54 L253 54 Z" fill="url(#gold3d)" />
  </g>
</svg>
`,

  '3d-queen': `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="queenGold" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="25%" stop-color="#fbbf24" />
      <stop offset="50%" stop-color="#d97706" />
      <stop offset="80%" stop-color="#92400e" />
      <stop offset="100%" stop-color="#451a03" />
    </linearGradient>
    <filter id="queenShadow" x="-20%" y="-20%" width="150%" height="150%">
      <feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#000" flood-opacity="0.55" />
    </filter>
  </defs>

  <ellipse cx="256" cy="460" rx="135" ry="22" fill="#000" opacity="0.45" filter="blur(9px)" />

  <g filter="url(#queenShadow)">
    <!-- Base -->
    <path d="M145 440 C145 422 185 416 256 416 C327 416 367 422 367 440 C367 454 327 460 256 460 C185 460 145 454 145 440 Z" fill="url(#queenGold)" />
    <ellipse cx="256" cy="425" rx="100" ry="12" fill="#fef9c3" opacity="0.75" />

    <!-- Stem -->
    <path d="M198 395 C190 325 210 270 220 220 C225 195 230 178 226 165 C240 162 272 162 286 165 C282 178 287 195 292 220 C302 270 322 325 314 395 Z" fill="url(#queenGold)" />
    <path d="M210 390 C205 330 220 280 230 230 C234 205 238 185 235 170 C242 168 250 168 255 170 C248 195 242 225 236 260 C228 305 222 350 225 390 Z" fill="#ffffff" opacity="0.4" />

    <!-- Collar -->
    <ellipse cx="256" cy="165" rx="52" ry="12" fill="url(#queenGold)" />
    <ellipse cx="256" cy="163" rx="46" ry="9" fill="#fffbeb" opacity="0.7" />

    <!-- Queen Coronet / Spikes -->
    <path d="M205 163 L190 100 L225 125 L256 85 L287 125 L322 100 L307 163 Z" fill="url(#queenGold)" />

    <!-- Coronet Pearl Orbs -->
    <circle cx="190" cy="98" r="9" fill="#ffffff" />
    <circle cx="225" cy="123" r="8" fill="#fef08a" />
    <circle cx="256" cy="80" r="12" fill="#ffffff" />
    <circle cx="287" cy="123" r="8" fill="#fef08a" />
    <circle cx="322" cy="98" r="9" fill="#ffffff" />
  </g>
</svg>
`,

  '3d-knight': `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="knightGold" x1="10%" y1="0%" x2="90%" y2="100%">
      <stop offset="0%" stop-color="#fffbeb" />
      <stop offset="20%" stop-color="#fbbf24" />
      <stop offset="50%" stop-color="#d97706" />
      <stop offset="75%" stop-color="#b45309" />
      <stop offset="100%" stop-color="#451a03" />
    </linearGradient>
    <filter id="knightShadow" x="-20%" y="-20%" width="150%" height="150%">
      <feDropShadow dx="0" dy="16" stdDeviation="15" flood-color="#000" flood-opacity="0.6" />
    </filter>
  </defs>

  <ellipse cx="256" cy="460" rx="140" ry="24" fill="#000" opacity="0.45" filter="blur(10px)" />

  <g filter="url(#knightShadow)">
    <!-- Base -->
    <path d="M145 440 C145 420 185 414 256 414 C327 414 367 420 367 440 C367 455 327 462 256 462 C185 462 145 455 145 440 Z" fill="url(#knightGold)" />
    <ellipse cx="256" cy="424" rx="100" ry="12" fill="#fef3c7" opacity="0.7" />

    <!-- Sculpted Steed Head & Neck -->
    <path d="M210 420 
             C210 390 190 350 175 315 
             C165 290 160 260 170 230 
             C175 215 190 200 180 180 
             C175 168 185 155 200 148 
             C210 142 225 130 230 110 
             C232 102 240 98 248 105 
             C252 110 258 122 265 125 
             C285 130 320 155 335 185 
             C350 215 355 250 352 280 
             C345 340 330 380 325 420 Z" 
          fill="url(#knightGold)" />

    <!-- Mane ridges with metallic contrast -->
    <path d="M245 110 C270 140 295 160 335 190 C345 220 350 260 348 290 C335 255 325 215 295 180 C275 160 255 135 245 110 Z" fill="#fef08a" opacity="0.8" />

    <!-- Snout & Jaw Depth -->
    <path d="M175 225 C160 245 165 270 185 285 C210 300 230 305 240 300 C248 295 245 280 230 270 C210 260 195 250 188 230 Z" fill="#92400e" opacity="0.6" />

    <!-- Piercing Knight Eye -->
    <circle cx="218" cy="180" r="8" fill="#ffffff" />
    <circle cx="219" cy="180" r="5" fill="#451a03" />
    <circle cx="221" cy="178" r="2" fill="#ffffff" />

    <!-- Dynamic Muscle Highlight Line -->
    <path d="M235 195 C250 230 265 280 270 340 C272 365 270 395 268 415" stroke="#ffffff" stroke-width="6" stroke-linecap="round" fill="none" opacity="0.5" />
  </g>
</svg>
`,

  '3d-rook': `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="rookGold" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#fef9c3" />
      <stop offset="25%" stop-color="#fbbf24" />
      <stop offset="50%" stop-color="#d97706" />
      <stop offset="80%" stop-color="#92400e" />
      <stop offset="100%" stop-color="#451a03" />
    </linearGradient>
    <filter id="rookShadow" x="-20%" y="-20%" width="150%" height="150%">
      <feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#000" flood-opacity="0.6" />
    </filter>
  </defs>

  <ellipse cx="256" cy="460" rx="135" ry="22" fill="#000" opacity="0.45" filter="blur(9px)" />

  <g filter="url(#rookShadow)">
    <!-- Base -->
    <path d="M145 440 C145 422 185 416 256 416 C327 416 367 422 367 440 C367 454 327 460 256 460 C185 460 145 454 145 440 Z" fill="url(#rookGold)" />
    <ellipse cx="256" cy="425" rx="100" ry="12" fill="#fef9c3" opacity="0.75" />

    <!-- Heavy Fortress Tower Stem -->
    <path d="M190 410 L210 200 L302 200 L322 410 Z" fill="url(#rookGold)" />

    <!-- Specular Highlight on tower wall -->
    <path d="M208 405 L224 205 L242 205 L226 405 Z" fill="#ffffff" opacity="0.45" />

    <!-- Tower Cornice / Upper Collar -->
    <ellipse cx="256" cy="195" rx="64" ry="14" fill="url(#rookGold)" />
    <ellipse cx="256" cy="192" rx="58" ry="11" fill="#fffbeb" opacity="0.8" />

    <!-- Castle Turret Battlements -->
    <path d="M188 190 
             L188 110 
             L215 110 
             L215 138 
             L238 138 
             L238 110 
             L274 110 
             L274 138 
             L297 138 
             L297 110 
             L324 110 
             L324 190 Z" 
          fill="url(#rookGold)" />

    <!-- Turret Inner Shadow -->
    <path d="M215 138 L238 138 L238 144 L215 144 Z" fill="#451a03" opacity="0.7" />
    <path d="M274 138 L297 138 L297 144 L274 144 Z" fill="#451a03" opacity="0.7" />
  </g>
</svg>
`,

  '3d-pawn': `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="pawnGold" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#fef9c3" />
      <stop offset="25%" stop-color="#fbbf24" />
      <stop offset="50%" stop-color="#d97706" />
      <stop offset="80%" stop-color="#92400e" />
      <stop offset="100%" stop-color="#451a03" />
    </linearGradient>
    <radialGradient id="sphereLight" cx="35%" cy="30%" r="65%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="35%" stop-color="#fde047" />
      <stop offset="70%" stop-color="#b45309" />
      <stop offset="100%" stop-color="#451a03" />
    </radialGradient>
    <filter id="pawnShadow" x="-20%" y="-20%" width="150%" height="150%">
      <feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#000" flood-opacity="0.6" />
    </filter>
  </defs>

  <ellipse cx="256" cy="460" rx="125" ry="20" fill="#000" opacity="0.45" filter="blur(9px)" />

  <g filter="url(#pawnShadow)">
    <!-- Base -->
    <path d="M160 440 C160 422 195 416 256 416 C317 416 352 422 352 440 C352 454 317 460 256 460 C195 460 160 454 160 440 Z" fill="url(#pawnGold)" />
    <ellipse cx="256" cy="426" rx="85" ry="11" fill="#fef9c3" opacity="0.75" />

    <!-- Stem -->
    <path d="M205 405 C200 340 215 280 226 230 C234 230 278 230 286 230 C297 280 312 340 307 405 Z" fill="url(#pawnGold)" />
    <path d="M216 400 C212 345 225 295 234 240 L248 240 C238 295 228 345 230 400 Z" fill="#ffffff" opacity="0.4" />

    <!-- Neck Collar -->
    <ellipse cx="256" cy="225" rx="46" ry="11" fill="url(#pawnGold)" />
    <ellipse cx="256" cy="222" rx="40" ry="8" fill="#fffbeb" opacity="0.8" />

    <!-- Spherical Crown Head -->
    <circle cx="256" cy="155" r="58" fill="url(#sphereLight)" />
  </g>
</svg>
`,

  '3d-trophy': `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="trophyGold" x1="10%" y1="0%" x2="90%" y2="100%">
      <stop offset="0%" stop-color="#fffbeb" />
      <stop offset="20%" stop-color="#fef08a" />
      <stop offset="45%" stop-color="#f59e0b" />
      <stop offset="70%" stop-color="#d97706" />
      <stop offset="100%" stop-color="#78350f" />
    </linearGradient>
    <linearGradient id="woodPlinth" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#271305" />
      <stop offset="50%" stop-color="#4e270d" />
      <stop offset="100%" stop-color="#1f0f04" />
    </linearGradient>
    <filter id="trophyShadow" x="-20%" y="-20%" width="150%" height="150%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#000" flood-opacity="0.6" />
    </filter>
  </defs>

  <ellipse cx="256" cy="460" rx="150" ry="24" fill="#000" opacity="0.45" filter="blur(10px)" />

  <g filter="url(#trophyShadow)">
    <!-- Mahogany Plinth Base -->
    <path d="M150 435 L170 385 L342 385 L362 435 Z" fill="url(#woodPlinth)" />
    <!-- Gold Plaque on base -->
    <rect x="200" y="398" width="112" height="26" rx="4" fill="url(#trophyGold)" />
    <!-- Pedestal connector -->
    <ellipse cx="256" cy="380" rx="60" ry="12" fill="url(#trophyGold)" />
    <path d="M236 380 L242 300 L270 300 L276 380 Z" fill="url(#trophyGold)" />

    <!-- Trophy Cup Body -->
    <path d="M180 150 C180 260 215 305 256 305 C297 305 332 260 332 150 Z" fill="url(#trophyGold)" />
    <!-- Specular highlight streak on cup -->
    <path d="M200 155 C202 245 220 280 236 295 C226 270 216 235 214 155 Z" fill="#ffffff" opacity="0.5" />

    <!-- Cup Rim -->
    <ellipse cx="256" cy="150" rx="76" ry="16" fill="url(#trophyGold)" />
    <ellipse cx="256" cy="148" rx="70" ry="12" fill="#fffbeb" opacity="0.8" />

    <!-- Left Handle -->
    <path d="M185 165 C120 170 120 240 195 260 L195 242 C145 225 145 185 185 180 Z" fill="url(#trophyGold)" />
    <!-- Right Handle -->
    <path d="M327 165 C392 170 392 240 317 260 L317 242 C367 225 367 185 327 180 Z" fill="url(#trophyGold)" />

    <!-- Star Emblem on Cup -->
    <polygon points="256,185 262,203 281,203 266,214 271,232 256,221 241,232 246,214 231,203 250,203" fill="#ffffff" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.3))" />
  </g>
</svg>
`
};

async function generate() {
  console.log('Generating 3D piece SVGs and high-speed WebP renders...');
  
  for (const [name, svgContent] of Object.entries(pieces)) {
    const svgPath = path.join(outputDir, `${name}.svg`);
    fs.writeFileSync(svgPath, svgContent.trim());
    console.log(`Saved SVG: ${name}.svg`);

    // Render to 512x512 transparent WebP
    const webpPath = path.join(outputDir, `${name}.webp`);
    await sharp(Buffer.from(svgContent.trim()))
      .resize(512, 512)
      .webp({ quality: 90, alphaQuality: 100, effort: 6 })
      .toFile(webpPath);
    
    const size = fs.statSync(webpPath).size;
    console.log(`Rendered WebP: ${name}.webp (${Math.round(size/1024)}KB)`);
  }
}

generate().then(() => console.log('All 3D assets generated successfully!'));
