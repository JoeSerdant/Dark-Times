import { Component, useState } from 'react';
import { useUi } from '../store.js';
import { reportCrash, clearCrash, rescueSave, crashReport, RESCUE_SLOT } from '../crash.js';
import { goMenu } from '../actions.js';
import { slotName } from '../saves.js';
import { VERSION_LABEL } from '../../version.js';

/**
 * Hranice chyb (1.0): když se rozhraní při vykreslení zhroutí, místo prázdné obrazovky ukáže okno chyby.
 * „Zkusit pokračovat“ zkusí rozhraní vykreslit znovu (klíč `retry` vynutí nové připojení potomků).
 */
export class CrashBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false, retry: 0 }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { reportCrash(error, 'rozhraní'); }
  render() {
    if (this.state.failed) return <CrashDialog onRetry={() => { clearCrash(); this.setState((s) => ({ failed: false, retry: s.retry + 1 })); }} />;
    return <div key={this.state.retry} style={{ display: 'contents' }}>{this.props.children}</div>;
  }
}

/** Okno chyby: záchranné uložení, pokračování, návrat do menu a kopie hlášení. Bez `onRetry` se otevírá z kroku hry (stav v `ui.crash`). */
export function CrashDialog({ onRetry }) {
  const crash = useUi((s) => s.crash);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  if (!crash) return null;
  const save = async () => {
    setBusy(true);
    const err = await rescueSave();
    setBusy(false);
    setMsg(err || `Hra je uložená ve slotu „${slotName(RESCUE_SLOT)}“ – najdete ji v okně Načíst hru.`);
  };
  const copy = () => {
    const text = crashReport(crash, VERSION_LABEL);
    try { navigator.clipboard.writeText(text).then(() => setMsg('Hlášení je ve schránce.'), () => setMsg('Kopírování se nepovedlo.')); } catch { setMsg('Kopírování se nepovedlo.'); }
  };
  const retry = onRetry || clearCrash;
  const menu = () => { clearCrash(); goMenu(); if (onRetry) onRetry(); };
  return (
    <div className="scrim crash-scrim" role="presentation">
      <div className="panel dialog wide crash" role="alertdialog" aria-label="Hra narazila na chybu">
        <h2>Hra narazila na chybu</h2>
        <p className="muted">Čas se zastavil. Rozehranou hru můžete uložit do záchranného slotu a pak pokračovat, nebo ji později načíst.</p>
        <pre className="crash-detail">{crash.msg}{crash.stack ? `\n\n${crash.stack}` : ''}</pre>
        {msg ? <p className="crash-msg" role="status">{msg}</p> : null}
        <div className="stack">
          <button className="btn primary" onClick={save} disabled={busy} autoFocus>{busy ? 'Ukládám…' : 'Uložit záchrannou pozici'}</button>
          <button className="btn" onClick={retry}>Zkusit pokračovat</button>
          <button className="btn" onClick={copy}>Zkopírovat hlášení chyby</button>
          <button className="btn danger" onClick={menu}>Hlavní menu</button>
        </div>
      </div>
    </div>
  );
}
