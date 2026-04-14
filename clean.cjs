const fs = require('fs');
let fileContent = fs.readFileSync('src/views/newtree.vue', 'utf8');

// The divs to remove look like:
// <div class="tulip flower1 ..."><div class="peak"></div></div>
// <div class="heart ..."></div>
// <div class="flower ...">...lots of nested petals...</div>

fileContent = fileContent.replace(/<div class="tulip[^>]*>\s*<div class="peak"><\/div>\s*<\/div>/g, '');
fileContent = fileContent.replace(/<div class="heart[^>]*>\s*<\/div>/g, '');

fileContent = fileContent.replace(/<div class="flower[^>]*>[\s\S]*?<div class="petal">\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/g, '');
fileContent = fileContent.replace(/<div class="flower[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/g, '');

fs.writeFileSync('src/views/newtree.vue', fileContent);
console.log("Cleanup done.");
