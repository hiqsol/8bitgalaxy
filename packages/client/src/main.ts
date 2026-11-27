import { createApp } from 'vue';
import App from './App.vue';
import { PP } from './look';
import { resumeSession } from './session';

// the page styles of the look, only one is loaded
await (PP ? import('./pp/pp.css') : import('./style.css'));

resumeSession();
createApp(App).mount('#app');
