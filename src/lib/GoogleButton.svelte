<script lang="ts">
  // "Sign in with Google" button drawn to Google's branding guidelines
  // (developers.google.com/identity/branding-guidelines): the standard four-color G on white, a #747775 outline,
  // Roboto Medium 14px, and the dark variant (#131314 fill, #8E918F outline) in dark mode. Not restyled to match the app.
  import '@fontsource/roboto/latin-500.css';
  let { label = 'Continue with Google', disabled = false, onclick }: { label?: string; disabled?: boolean; onclick: () => void } = $props();
</script>

<button class="gsi" type="button" {disabled} {onclick}>
  <svg class="g" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
  <span>{label}</span>
</button>

<style>
  .gsi {
    position: relative; display: flex; align-items: center; justify-content: center; gap: 10px;
    width: 100%; min-height: 48px; padding: 0 12px;
    border: 1px solid #747775; border-radius: 24px; background: #fff; color: #1f1f1f;
    font: 500 14px/20px Roboto, Arial, sans-serif; letter-spacing: 0.25px; cursor: pointer;
    transition: background-color 0.218s, box-shadow 0.218s;
  }
  .gsi .g { position: absolute; left: 14px; }
  .gsi:hover { box-shadow: 0 1px 2px 0 rgba(60, 64, 67, 0.3), 0 1px 3px 1px rgba(60, 64, 67, 0.15); background: #f8f9fa; }
  .gsi:active { background: #ececec; }
  .gsi:focus-visible { outline: 2px solid #0b57d0; outline-offset: 2px; }
  .gsi:disabled { cursor: default; opacity: 0.5; box-shadow: none; }
  :global(:root[data-theme='dark']) .gsi { border-color: #8e918f; background: #131314; color: #e3e3e3; }
  :global(:root[data-theme='dark']) .gsi:hover { background: #1e1f20; }
  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .gsi { border-color: #8e918f; background: #131314; color: #e3e3e3; }
    :global(:root:not([data-theme='light'])) .gsi:hover { background: #1e1f20; }
  }
</style>
