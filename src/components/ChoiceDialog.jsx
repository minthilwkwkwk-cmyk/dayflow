import Modal from './Modal.jsx';

/** Dialog pilihan cakupan aksi (mis. "hanya tanggal ini" atau "seluruh rutinitas"). options: [{ label, description, onSelect, danger? }] */
export default function ChoiceDialog({ title, message, options, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel}>
      {message && <p className="text-sm text-muted">{message}</p>}
      <div className="mt-4 flex flex-col gap-2">
        {options.map((o, i) => (
          <button key={o.label} type="button" data-autofocus={i === 0 ? '' : undefined} onClick={o.onSelect}
            className={`rounded-xl border px-4 py-3 text-left transition-colors hover:bg-raised ${o.danger ? 'border-danger/40' : 'border-line'}`}>
            <span className={`block text-sm font-medium ${o.danger ? 'text-danger' : ''}`}>{o.label}</span>
            {o.description && <span className="mt-0.5 block text-xs text-muted">{o.description}</span>}
          </button>
        ))}
      </div>
      <div className="mt-3 flex justify-end">
        <button type="button" className="btn-ghost" onClick={onCancel}>Batal</button>
      </div>
    </Modal>
  );
}
