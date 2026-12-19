// A4 print layout (PROJECT.md §8.5). Plain HTML + its own CSS, no Mantine components.
// `?print=1` opens the browser print dialog automatically.
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { invoiceApi } from '../lib/invoiceApi.js';
import { periodLabel } from '../lib/dates.js';
import { formatDate, formatRupiah } from '../lib/format.js';
import './InvoicePrint.css';

function Stamp({ invoice }) {
  if (invoice.status === 'PAID') {
    return (
      <div className="ip-stamp ip-stamp-paid">
        <div className="ip-stamp-text">LUNAS</div>
        <div className="ip-stamp-date">{formatDate(invoice.paidAt)}</div>
      </div>
    );
  }
  if (invoice.status === 'CANCELLED') {
    return (
      <div className="ip-stamp ip-stamp-cancelled">
        <div className="ip-stamp-text">DIBATALKAN</div>
      </div>
    );
  }
  return null;
}

export default function InvoicePrint() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const autoPrint = searchParams.get('print') === '1';
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([invoiceApi.get(id), api.get('/api/settings')])
      .then(([invoice, settings]) => { if (!cancelled) setData({ invoice, settings }); })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [id]);

  // The document title becomes the default PDF file name.
  useEffect(() => {
    if (!data) return undefined;
    const previous = document.title;
    document.title = `Invoice ${data.invoice.number.replaceAll('/', '-')}`;
    return () => { document.title = previous; };
  }, [data]);

  useEffect(() => {
    if (!data || !autoPrint) return undefined;
    const timer = setTimeout(() => window.print(), 300);
    return () => clearTimeout(timer);
  }, [data, autoPrint]);

  if (error) return <div className="ip-root"><p className="ip-message">{error}</p></div>;
  if (!data) return <div className="ip-root"><p className="ip-message">Memuat invoice…</p></div>;

  const { invoice, settings } = data;
  const { client } = invoice;
  const accountName = settings.bankAccountName || settings.senderName;
  const hasBank = settings.bankName || settings.bankAccountNumber;

  return (
    <div className="ip-root">
      <div className="ip-toolbar ip-no-print">
        <Link to={`/invoices/${invoice.id}`}>← Kembali ke invoice</Link>
        <button type="button" className="ip-button" onClick={() => window.print()}>Print / Save PDF</button>
      </div>

      <article className="ip-page">
        <header className="ip-header">
          <div>
            <div className="ip-sender-name">{settings.senderName || 'Nama pengirim'}</div>
            {settings.senderAddress && <div className="ip-muted" style={{ whiteSpace: 'pre-line' }}>{settings.senderAddress}</div>}
            {settings.senderPhone && <div className="ip-muted">{settings.senderPhone}</div>}
            {settings.senderEmail && <div className="ip-muted">{settings.senderEmail}</div>}
          </div>
          <div className="ip-meta">
            <div className="ip-title">INVOICE</div>
            <table>
              <tbody>
                <tr><td>Nomor</td><td>{invoice.number}</td></tr>
                <tr><td>Tanggal</td><td>{formatDate(invoice.issueDate)}</td></tr>
                <tr><td>Jatuh tempo</td><td>{formatDate(invoice.dueDate)}</td></tr>
                <tr><td>Periode</td><td>{periodLabel(invoice.period)}</td></tr>
              </tbody>
            </table>
          </div>
        </header>

        <hr className="ip-rule" />

        <section className="ip-billto">
          <div className="ip-label">Ditagihkan kepada</div>
          <strong>{client.billTo || client.name}</strong>
          {client.billTo && <div>{client.name}</div>}
          {client.address && <div className="ip-muted" style={{ whiteSpace: 'pre-line' }}>{client.address}</div>}
          {client.phone && <div className="ip-muted">{client.phone}</div>}
        </section>

        <table className="ip-items">
          <thead>
            <tr>
              <th>Deskripsi</th>
              <th className="ip-num">Qty</th>
              <th className="ip-num">Harga</th>
              <th className="ip-num">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item) => (
              <tr key={item.id}>
                <td>{item.description}</td>
                <td className="ip-num">{item.qty}</td>
                <td className="ip-num">{formatRupiah(item.unitPrice)}</td>
                <td className="ip-num">{formatRupiah(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ip-total">
          <span>Total</span>
          <span>{formatRupiah(invoice.total)}</span>
        </div>

        <div className="ip-bottom">
          {hasBank && (
            <section className="ip-bank">
              <div className="ip-label">Pembayaran via transfer</div>
              <table>
                <tbody>
                  <tr><td>Bank</td><td>{settings.bankName}</td></tr>
                  <tr><td>No. rekening</td><td>{settings.bankAccountNumber}</td></tr>
                  <tr><td>Atas nama</td><td>{accountName}</td></tr>
                </tbody>
              </table>
            </section>
          )}
          <Stamp invoice={invoice} />
        </div>

        <p className="ip-footer">Terima kasih atas kepercayaannya.</p>
      </article>
    </div>
  );
}
