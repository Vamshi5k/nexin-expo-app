import { api } from '@/core/api';
import { historyApi, isInvoiceNotPdf, isPdf, messageIn } from '@/features/history/api/history.api';

const mockFiles: { uri: string; bytes?: Uint8Array; created?: object }[] = [];

jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  File: jest.fn().mockImplementation((dir: string, name: string) => {
    const file = {
      uri: `${dir}/${name}`,
      create: jest.fn((options: object) => {
        file.created = options;
      }),
      write: jest.fn(async (bytes: Uint8Array) => {
        file.bytes = bytes;
      }),
      created: undefined as object | undefined,
      bytes: undefined as Uint8Array | undefined,
    };
    mockFiles.push(file);
    return file;
  }),
}));

const bytesOf = (text: string) => new Uint8Array([...text].map(c => c.charCodeAt(0)));

afterEach(() => {
  jest.restoreAllMocks();
  mockFiles.length = 0;
});

describe('isPdf / messageIn', () => {
  it('knows a PDF by its first bytes', () => {
    expect(isPdf(bytesOf('%PDF-1.7\n...'))).toBe(true);
    expect(isPdf(bytesOf('{"message":"nope"}'))).toBe(false);
    expect(isPdf(new Uint8Array())).toBe(false);
  });

  it('reads the message out of a JSON error body', () => {
    expect(messageIn(bytesOf('{"success":false,"message":"Invoice not found"}'))).toBe(
      'Invoice not found',
    );
    expect(messageIn(bytesOf('<html>502</html>'))).toBeNull();
    expect(messageIn(bytesOf('{"message":""}'))).toBeNull();
  });
});

describe('downloadInvoicePdf', () => {
  it('fetches through the API client and saves the PDF bytes to the cache', async () => {
    const pdf = bytesOf('%PDF-1.7 body');
    const get = jest.spyOn(api, 'get').mockResolvedValue({ data: pdf.buffer } as never);

    await expect(historyApi.downloadInvoicePdf('41', 'invoice-9001.pdf')).resolves.toBe(
      'file:///cache/invoice-9001.pdf',
    );
    expect(get).toHaveBeenCalledWith('/invoice/41', {
      responseType: 'arraybuffer',
      headers: { Accept: 'application/pdf' },
    });
    expect(mockFiles[0].created).toEqual({ overwrite: true });
    expect(mockFiles[0].bytes).toEqual(pdf);
  });

  it('never saves an error page as a PDF', async () => {
    jest
      .spyOn(api, 'get')
      .mockResolvedValue({
        data: bytesOf('{"message":"Invoice generation failed"}').buffer,
      } as never);

    const error = await historyApi.downloadInvoicePdf('41', 'x.pdf').catch((e: unknown) => e);
    expect(isInvoiceNotPdf(error)).toBe(true);
    expect((error as { serverMessage: string }).serverMessage).toBe('Invoice generation failed');
    expect(mockFiles).toHaveLength(0);
  });
});
