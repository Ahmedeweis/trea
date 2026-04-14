const fs = require('fs');

let f = fs.readFileSync('src/views/newtree.vue', 'utf8');

let leafCounter = 0;

f = f.replace(/<div class="leaf leaf(\d+)"><\/div>/g, (match, p1) => {
    let index = leafCounter++;
    return `<div class="leaf leaf${p1}" @click="openModal(${index})"><span class="leaf-label" v-if="peopleData[${index}]">{{ peopleData[${index}].name }}</span></div>`;
});

// Now let's inject the Modal and Panzoom logic.
const scriptSetupIndex = f.indexOf('<script setup>');
const scriptEndIndex = f.indexOf('</script>');

const scriptContent = f.substring(scriptSetupIndex + '<script setup>'.length, scriptEndIndex);

const newScript = `
import { onMounted, ref } from 'vue';
import Scene from 'scenejs';
import Panzoom from '@panzoom/panzoom';
import Swal from 'sweetalert2';

// 41 mock people
const peopleData = ref(Array.from({ length: 41 }, (_, i) => ({
    id: i,
    name: 'Person ' + (i + 1),
    city: 'City ' + (i % 5),
    phone: '555-0' + i,
    jobTitle: 'Developer',
    birthYear: 1980 + (i % 20)
})));

const editingPerson = ref(null);
const editIndex = ref(-1);
const isModalOpen = ref(false);

const openModal = (index) => {
    editIndex.value = index;
    // ensure the object exists
    if (!peopleData.value[index]) {
        peopleData.value[index] = { id: index, name: 'New Person', city: '', phone: '', jobTitle: '', birthYear: '' };
    }
    editingPerson.value = JSON.parse(JSON.stringify(peopleData.value[index]));
    isModalOpen.value = true;
};

const saveModal = () => {
    peopleData.value[editIndex.value] = editingPerson.value;
    isModalOpen.value = false;
};

onMounted(() => {
    // Panzoom init
    const elem = document.querySelector('.background');
    if (elem) {
        const panzoom = Panzoom(elem, {
            maxScale: 5,
            minScale: 0.2,
            contain: 'outside',
            cursor: 'grab'
        });
        elem.parentElement.addEventListener('wheel', panzoom.zoomWithWheel);
    }

    var sceneTree = new Scene({
        ".tree": {
            0: { transform: "scale(0)" },
            1.5: { transform: "scale(1)" }
        }
    }, {
        selector: true
    });

    var branchs = document.querySelectorAll(".tree .branch, .tree .leaf, .tree .flower1");
    var depths = [0, 0, 0];

    for (var i = 0; i < branchs.length; ++i) {
        var sceneItem = sceneTree.newItem("item" + i);
        var className = branchs[i].className;

        if (~className.indexOf("branch-inner")) {
            ++depths[1];
            depths[2] = 0;
        } else if (~className.indexOf("branch")) {
            ++depths[0];
            depths[1] = 0;
            depths[2] = 0;
        } else if (~className.indexOf("leaf") || ~className.indexOf("flower1")) {
            ++depths[2];
        }
        sceneItem.setElement(branchs[i]);
        sceneItem.setCSS(0, ["transform"]);

        var time = 1 + depths[0] * 0.5 + depths[1] * 0.5 + depths[2] * 0.5;
        sceneItem.set(time, "transform", "scale", 0);
        sceneItem.set(time + 1, "transform", "scale", 1);
    }

    sceneTree.playCSS();
});
`;

f = f.slice(0, scriptSetupIndex + '<script setup>'.length) + newScript + f.slice(scriptEndIndex);

// Add Modal Template at the bottom of the <template>
const templateEndIndex = f.lastIndexOf('</template>');
const modalTemplate = \`
    <div v-if="isModalOpen" class="fixed inset-0 bg-black/50 flex align-middle justify-center items-center z-50">
        <div class="bg-white rounded-lg shadow-xl p-8 w-full max-w-md mx-4 animate-scale-up" @click.stop>
            <h2 class="text-2xl font-bold mb-6 text-gray-800">Edit Details</h2>
            
            <div class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
                    <input v-model="editingPerson.name" type="text" class="w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">City</label>
                    <input v-model="editingPerson.city" type="text" class="w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                    <input v-model="editingPerson.phone" type="text" class="w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Job Title</label>
                    <input v-model="editingPerson.jobTitle" type="text" class="w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Birth Year</label>
                    <input v-model="editingPerson.birthYear" type="number" class="w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none">
                </div>
            </div>

            <div class="mt-8 flex justify-end gap-3">
                <button @click="isModalOpen = false" class="px-5 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors">Cancel</button>
                <button @click="saveModal" class="px-5 py-2 text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors shadow-sm">Save Changes</button>
            </div>
        </div>
    </div>
\`;

f = f.slice(0, templateEndIndex) + modalTemplate + f.slice(templateEndIndex);

// Add CSS for leaf-label and parent interaction
f += \`
<style>
#panzoom-container { overflow: hidden; width: 100vw; height: 100vh; position: fixed; top: 0; left: 0; }
.leaf { cursor: pointer; transition: transform 0.2s; }
.leaf:hover { transform: scale(1.2) !important; z-index: 10; z-index: 1000 !important; }
.leaf-label {
    position: absolute;
    top: -25px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(255, 255, 255, 0.9);
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 10px;
    font-weight: 600;
    color: #333;
    box-shadow: 0 1px 3px rgba(0,0,0,0.2);
    white-space: nowrap;
    pointer-events: none;
    z-index: 50;
    opacity: 0;
    transition: opacity 0.2s;
}
.leaf:hover .leaf-label { opacity: 1; }
@keyframes scaleUp {
  0% { transform: scale(0.9); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
.animate-scale-up { animation: scaleUp 0.3s ease-out forwards; }
</style>
\`;

fs.writeFileSync('src/views/newtree.vue', f);
console.log('Script processed successfully.');
