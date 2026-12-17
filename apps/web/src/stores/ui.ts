import { createSyncStore } from "../lib/syncStore";

export type ModalType = "import" | "export" | "commandPalette" | "versionHistory" | null;

export interface UiStore {
  modal: ModalType;
}

const [uiState, setUiState] = createSyncStore<UiStore>({
  modal: null,
});

export function useUiStore() {
  return {
    store: uiState,

    openModal(modal: ModalType) {
      setUiState((s) => {
        s.modal = modal;
      });
    },

    closeModal() {
      setUiState((s) => {
        s.modal = null;
      });
    },
  };
}

export const uiStore = useUiStore();
