    const CENTRAL_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAtlA1IHiRMfcxXIVhyp3w
r6k6LoPOh6c/YHpTSAAO8BeHQV3dl6va6fjpwLGOz0Y12rGIOpmkLXXbTjGGgGZk
6j7jbxheVcZx7sdZzeKwD/IAzkKhp5taIRztZhT7ImyzpL/p4/8OE+GYG8vskhE8
KRuGIIGQgCcphufp0JnttkQxSTl7Kah3MX4cCh/TRIWpJVv3/Cn7Lur1DGL/E3Gu
ykAyos3ou564kQM02L9l6deYOgebTf2qWAUiOuIt0tCRyaK2f3hJD8WQrAltJkfW
ULYKO4/nQyelfN/2QYVIBn05EmeJUoByJ9P4nRXfgmNFmstWV3WOwLKlA15ol/DK
teNxy3CSrV0q7obBxrvOnLuF4AWL7ovsqDklC8Za8GkE6aBa4Bi/dcbtgigLWE/a
IP2OyDXxJA3+Nt8Scyzjzc5uKaBQGysTisjeZyYoJp0/UB5MKOXlhV42bF4hZmdF
ffs+Jl1W616eyMuQQ3+qfvLYYtanP1HJIveGIdX0fteVAgMBAAE=
-----END PUBLIC KEY-----`;
    const toBase64 = value => {
      const bytes = new Uint8Array(value);
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return btoa(binary);
    };
    const publicKeyBytes = () => {
      const binary = atob(CENTRAL_PUBLIC_KEY.replace(/-----[^-]+-----|\s/g, ''));
      return Uint8Array.from(binary, character => character.charCodeAt(0));
    };
    async function encryptPolytechCredentials(username, password, portalConsent) {
      if (!window.crypto?.subtle) throw new Error('Шифрование недоступно в этом браузере.');
      const publicKey = await crypto.subtle.importKey(
        'spki', publicKeyBytes(), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']
      );
      const aesKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const plaintext = new TextEncoder().encode(JSON.stringify({ username, password, portalConsent:portalConsent===true }));
      const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plaintext);
      const rawKey = await crypto.subtle.exportKey('raw', aesKey);
      const wrappedKey = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, publicKey, rawKey);
      return { wrappedKey: toBase64(wrappedKey), iv: toBase64(iv), ciphertext: toBase64(ciphertext) };
    }
