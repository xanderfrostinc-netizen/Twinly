/**
 * Signal-Inspired E2EE Service
 * Uses ECDH for key exchange and AES-GCM for encryption.
 */

export const cryptoService = {
  async generateKeyPair() {
    const keyPair = await window.crypto.subtle.generateKey(
      { name: "ECDH", namedCurve: "P-256" },
      true,
      ["deriveKey", "deriveBits"]
    );
    const publicKey = await window.crypto.subtle.exportKey("spki", keyPair.publicKey);
    const privateKey = await window.crypto.subtle.exportKey("pkcs8", keyPair.privateKey);
    
    return {
      publicKey: btoa(String.fromCharCode(...new Uint8Array(publicKey))),
      privateKey: btoa(String.fromCharCode(...new Uint8Array(privateKey)))
    };
  },

  async deriveSharedSecret(privateKeyB64: string, otherPublicKeyB64: string) {
    const privateKeyBuffer = Uint8Array.from(atob(privateKeyB64), c => c.charCodeAt(0));
    const otherPublicKeyBuffer = Uint8Array.from(atob(otherPublicKeyB64), c => c.charCodeAt(0));

    const privateKey = await window.crypto.subtle.importKey(
      "pkcs8",
      privateKeyBuffer,
      { name: "ECDH", namedCurve: "P-256" },
      false,
      ["deriveKey"]
    );

    const otherPublicKey = await window.crypto.subtle.importKey(
      "spki",
      otherPublicKeyBuffer,
      { name: "ECDH", namedCurve: "P-256" },
      false,
      []
    );

    return await window.crypto.subtle.deriveKey(
      { name: "ECDH", public: otherPublicKey },
      privateKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  },

  async encrypt(text: string, sharedSecret: CryptoKey) {
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(text);
    const encrypted = await window.crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      sharedSecret,
      encoded
    );

    return {
      cipher: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
      iv: btoa(String.fromCharCode(...new Uint8Array(iv)))
    };
  },

  async decrypt(cipherB64: string, ivB64: string, sharedSecret: CryptoKey) {
    const cipher = Uint8Array.from(atob(cipherB64), c => c.charCodeAt(0));
    const iv = Uint8Array.from(atob(ivB64), c => c.charCodeAt(0));
    
    const decrypted = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      sharedSecret,
      cipher
    );

    return new TextDecoder().decode(decrypted);
  },

  async generateRandomKey() {
    const key = await window.crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"]
    );
    const exported = await window.crypto.subtle.exportKey("raw", key);
    return {
      key,
      raw: btoa(String.fromCharCode(...new Uint8Array(exported)))
    };
  },

  async importRawKey(rawB64: string) {
    const raw = Uint8Array.from(atob(rawB64), c => c.charCodeAt(0));
    return await window.crypto.subtle.importKey(
      "raw",
      raw,
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"]
    );
  }
};
