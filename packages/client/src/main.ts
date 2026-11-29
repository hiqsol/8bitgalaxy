import { createApp } from 'vue';
import App from './App.vue';
import { PP } from './look';
import { resumeSession } from './session';
import { initSkin } from './skin/skin';

// the page styles of the look, only one is loaded
await (PP ? import('./pp/pp.css') : import('./style.css'));

initSkin();
resumeSession();
createApp(App).mount('#app');
