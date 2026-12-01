import { useCallback } from 'react';

import { getErrorMessage } from '@/core/api';
import { useRequest } from '@/core/request';

import { useInvoiceDownload } from './useInvoiceDownload';
import { historyApi } from '../api/history.api';

// The receipt for one session, and its PDF.
export const useInvoice = (id: string) => {
  const load = useCallback(() => historyApi.getInvoice(id), [id]);
  const request = useRequest(load);
  const pdf = useInvoiceDownload();
  const invoice = request.data ?? null;

  return {
    invoice,
    loading: !invoice && request.loading,
    failed: !invoice && !request.loading && !!request.error,
    errorMessage: getErrorMessage(request.error),
    retry: () => void request.refetch(),
    canDownload: invoice?.status === 'completed' || invoice?.status === null,
    downloading: pdf.downloading,
    download: () => {
      if (invoice) pdf.download(invoice.id, invoice.transactionId);
    },
  };
};
