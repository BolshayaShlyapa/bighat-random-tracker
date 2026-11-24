const fs = require('fs');
const primerHtml = `<!DOCTYPE html>
<html>
<head><style>body { background: #111; color: #fff; font-family: sans-serif; }</style></head>
<body>
  <h2>primer.png (1471x554)</h2>
  <img src="../merch_ui/primer.png" style="max-width:100%">
  <h2>primer2.png (668x195)</h2>
  <img src="../merch_ui/primer2.png" style="max-width:100%">
  <h2>primer3.png (2337x1148)</h2>
  <img src="../merch_ui/primer3.png" style="max-width:100%">
  <h2>ui1.png (256x256)</h2>
  <img src="../merch_ui/ui1.png" style="background:#444">
  <h2>ui2.png (1024x1024)</h2>
  <img src="../merch_ui/ui2.png" style="background:#444; max-width:100%">
</body>
</html>`;
fs.writeFileSync('scratch/view_merch.html', primerHtml);
console.log('Written view_merch.html');
