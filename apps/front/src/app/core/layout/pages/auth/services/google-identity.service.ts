import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdConfiguration {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
  ux_mode?: 'popup' | 'redirect';
}

interface GoogleButtonConfiguration {
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  logo_alignment?: 'left' | 'center';
  width?: number;
  locale?: string;
}

interface GoogleAccountsIdApi {
  initialize(config: GoogleIdConfiguration): void;
  renderButton(parent: HTMLElement, options: GoogleButtonConfiguration): void;
}

interface GoogleGsiWindow extends Window {
  google?: {
    accounts?: {
      id?: GoogleAccountsIdApi;
    };
  };
}

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

/**
 * Carga el SDK oficial de Google Identity Services (OAuth 2.0) y renderiza
 * el botón nativo de inicio/registro con Google sin exponer secretos en frontend.
 */
@Injectable()
export class GoogleIdentityService {
  private readonly doc = inject(DOCUMENT, { optional: true });
  private loadPromise: Promise<boolean> | null = null;

  private getAccountsId(): GoogleAccountsIdApi | undefined {
    const win = this.doc?.defaultView as GoogleGsiWindow | null | undefined;
    return win?.google?.accounts?.id;
  }

  loadScript(): Promise<boolean> {
    if (this.getAccountsId()) {
      return Promise.resolve(true);
    }
    const doc = this.doc;
    if (!doc?.head) {
      return Promise.resolve(false);
    }
    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.loadPromise = new Promise<boolean>((resolve) => {
      const existing = doc.querySelector<HTMLScriptElement>(
        `script[src="${GIS_SCRIPT_SRC}"]`,
      );
      if (existing) {
        if (this.getAccountsId()) {
          resolve(true);
          return;
        }
        existing.addEventListener(
          'load',
          () => resolve(Boolean(this.getAccountsId())),
          {
            once: true,
          },
        );
        existing.addEventListener('error', () => resolve(false), {
          once: true,
        });
        return;
      }

      const script = doc.createElement('script');
      script.src = GIS_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve(Boolean(this.getAccountsId()));
      script.onerror = () => resolve(false);
      doc.head.appendChild(script);
    });

    return this.loadPromise;
  }

  async renderButton(
    container: HTMLElement,
    clientId: string,
    onCredential: (credential: string) => void,
    text: GoogleButtonConfiguration['text'] = 'continue_with',
  ): Promise<boolean> {
    const loaded = await this.loadScript();
    const accountsId = this.getAccountsId();
    if (!loaded || !accountsId || !clientId.trim()) {
      return false;
    }

    accountsId.initialize({
      client_id: clientId.trim(),
      ux_mode: 'popup',
      callback: (response) => {
        if (response.credential) {
          onCredential(response.credential);
        }
      },
    });

    container.innerHTML = '';
    accountsId.renderButton(container, {
      theme: 'outline',
      size: 'large',
      shape: 'pill',
      text,
      logo_alignment: 'left',
      width: Math.min(360, Math.max(240, container.clientWidth || 320)),
      locale: 'es',
    });

    return true;
  }
}
