// three.js add-ons (bloom and lens flares) import "three" by name.
// A browser does not know that name, so I change it to the real file.
const fs = require('fs');
const path = require('path');

const base = path.join(__dirname, '..', 'node_modules', 'three', 'examples', 'jsm');

// the add-ons this site uses (and the files they import themselves)
const ADDONS = [
    'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/UnrealBloomPass.js',
    'postprocessing/OutputPass.js', 'postprocessing/Pass.js', 'postprocessing/ShaderPass.js', 'postprocessing/MaskPass.js',
    'shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'shaders/OutputShader.js', 'objects/Lensflare.js'
];

function readAddon(name) {
    if (!ADDONS.includes(name)) return null;
    const code = fs.readFileSync(path.join(base, name), 'utf8');
    return code.replace(/from\s+'three'/g, "from '/vendor/three.module.min.js'");
}

module.exports = { ADDONS, readAddon };
