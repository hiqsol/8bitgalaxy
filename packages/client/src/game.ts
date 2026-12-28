import { createApp } from 'vue';
import App from './App.vue';
// after the App: the page styles come after the components' own
import './pp/pp.css';
import { resumeSession } from './session';

resumeSession();
createApp(App).mount('#app');
