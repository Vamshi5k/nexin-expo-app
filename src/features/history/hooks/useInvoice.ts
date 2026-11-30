import { useCallback } from 'react';

import { getErrorMessage, isApiError, statusOf } from '@/core/api';
import { log } from '@/core/log';
import { useAction, useRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { historyApi, isInvoiceNotPdf } from '../api/history.api';
import { INVOICE_COPY } from '../constants/history.constants';
import { invoiceFileName } from '../utils/history';
import { sharePdf } from '../utils/share';

// The receipt for one session, and its PDF: downloaded, then handed to the share sheet so the
// driver can save it to Files / Downloads or send it. The share sheet is the confirmation.
export const useInvoice = (id: string) => {
  const load = useCallback(() => historyApi.getInvoice(id), [id]);
  const request = useRequest(load);
  const download = useAction(historyApi.downloadInvoicePdf);
  const invoice = request.data ?? null;

  const save = async () => {
    if (!invoice || download.isPending) return;

    let uri: string;
    try {
      uri = await download.run(invoice.id, invoiceFileName(invoice.transactionId, invoice.id));
    } catch (error) {
      log.warn('invoice download failed', { error: String(error), status: statusOf(error) });
      toast.error(downloadMessage(error));
      return;
    }

    const shared = await sharePdf(uri, INVOICE_COPY.pdfTitle);
    if (shared === 'unavailable') toast.info(INVOICE_COPY.needsUpdate);
  };

  return {
    invoice,
    loading: !invoice && request.loading,
    failed: !invoice && !request.loading && !!request.error,
    errorMessage: getErrorMessage(request.error),
    retry: () => void request.refetch(),
    canDownload: invoice?.status === 'completed' || invoice?.status === null,
    downloading: download.isPending,
    download: () => void save(),
  };
};

// Why the download failed, in words a driver can act on.
function downloadMessage(error: unknown): string {
  if (statusOf(error) === 404) return INVOICE_COPY.notReady;
  if (isInvoiceNotPdf(error)) return error.serverMessage ?? INVOICE_COPY.downloadError;
  if (isApiError(error) && (error.kind === 'network' || error.kind === 'timeout')) {
    return getErrorMessage(error);
  }
  return INVOICE_COPY.downloadError;
}
