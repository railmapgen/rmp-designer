import rmgRuntime from '@railmapgen/rmg-runtime';
import { StrictMode } from 'react';
import { Provider } from 'react-redux';
import { HashRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import { createRoot, Root } from 'react-dom/client';
import AppRoot from './components/app-root';
import store, { runWithoutParamPersistence } from './redux';
import initStore from './redux/init';
import { setParam } from './redux/param/param-slice';
import { setAppState, setLogin } from './redux/app/app-slice';
import { Events } from './constants/constants';
import i18n from './i18n/config';
import { upgrade } from './util/save';

let root: Root;

const renderApp = () => {
    root = createRoot(document.getElementById('root') as HTMLDivElement);
    root.render(
        <StrictMode>
            <Provider store={store}>
                <I18nextProvider i18n={i18n}>
                    <HashRouter>
                        <AppRoot />
                    </HashRouter>
                </I18nextProvider>
            </Provider>
        </StrictMode>
    );
};

rmgRuntime.ready().then(() => {
    initStore(store);
    renderApp();
    rmgRuntime.injectUITools();
    rmgRuntime.event(Events.APP_LOAD, {});
});

const appState = localStorage.getItem('rmp-designer__app');
const param = localStorage.getItem('rmp-designer__param');
const account = localStorage.getItem('rmg-home__account');

appState !== null && store.dispatch(setAppState(JSON.parse(appState)));
account !== null && store.dispatch(setLogin(JSON.parse(account)));

let paramSyncSeq = 0;
const initialSyncSeq = ++paramSyncSeq;
upgrade(param).then(upgraded => {
    if (initialSyncSeq !== paramSyncSeq) return;
    const parsed = JSON.parse(upgraded);
    if (param !== null) {
        runWithoutParamPersistence(() => {
            store.dispatch(setParam(parsed));
        });
    } else {
        store.dispatch(setParam(parsed));
    }
});

if (typeof window !== 'undefined') {
    window.addEventListener('storage', e => {
        if (e.key !== 'rmp-designer__param' || e.newValue === null) return;
        const seq = ++paramSyncSeq;
        upgrade(e.newValue)
            .then(upgraded => {
                if (seq !== paramSyncSeq) return;
                runWithoutParamPersistence(() => {
                    store.dispatch(setParam(JSON.parse(upgraded)));
                });
            })
            .catch(() => undefined);
    });
}
