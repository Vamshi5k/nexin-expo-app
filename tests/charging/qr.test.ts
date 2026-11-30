import { parseChargerQr } from '@/features/charging/utils/qr';

// TODO(backend): #30, swap these for real charger QR samples once the backend shares them.
const HOST = 'https://app.example.com';

describe('parseChargerQr', () => {
  it.each([
    [`${HOST}/charger-details/13?connectorId=1`, '13', '1'],
    [`${HOST}/charger-details/13/?connectorId=2`, '13', '2'],
    [`${HOST}/charger-details/13?foo=bar&connectorId=12&x=y`, '13', '12'],
    [`${HOST}/en/charger-details/Kalpa_60KW_01?connectorId=3`, 'Kalpa_60KW_01', '3'],
    [`${HOST}/charger-details/Kalpa%2060KW?connectorId=1`, 'Kalpa 60KW', '1'],
    [`  ${HOST}/charger-details/7?connectorId=1#top \n`, '7', '1'],
    [`HTTP://other-brand.in/charger-details/7?connectorId=4`, '7', '4'],
  ])('reads %s', (text, chargerId, connectorId) => {
    expect(parseChargerQr(text)).toEqual({ ok: true, chargerId, connectorId });
  });

  it.each([
    ['', 'empty'],
    ['hello world', 'plain text'],
    ['8901234567890', 'a barcode number'],
    [`${HOST}/station/13?connectorId=1`, 'another path'],
    [`${HOST}/charger-details/?connectorId=1`, 'no charger id'],
    [`${HOST}/charger-details/13`, 'no connector'],
    [`${HOST}/charger-details/13?connectorId=`, 'an empty connector'],
    [`${HOST}/charger-details/13?connectorId=A`, 'a connector that is not a number'],
    [`${HOST}/charger-details/13?xconnectorId=1`, 'a look-alike parameter'],
    [`${HOST}/charger-details/13/extra?connectorId=1`, 'extra path after the id'],
    [`${HOST}/charger-details/%E0%A4?connectorId=1`, 'broken encoding'],
    ['charger-details/13?connectorId=1', 'no scheme'],
  ])('rejects %s (%s)', text => {
    expect(parseChargerQr(text)).toEqual({ ok: false });
  });
});
