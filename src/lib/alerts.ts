import Swal from 'sweetalert2';

const BASE_POPUP_CLASS = 'rounded-xl! border! border-[#262626]! shadow-2xl!';

const emeraldButton =
  'px-4 py-2 rounded-lg bg-[#10B981] text-xs font-semibold text-[#052E16] hover:bg-[#34D399] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/40';

const coralButton =
  'px-4 py-2 rounded-lg bg-[#F43F5E] text-xs font-semibold text-white hover:bg-[#E11D48] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E]/40';

const cancelButton =
  'px-4 py-2 rounded-lg border border-[#262626] bg-[#0E0E0E] text-xs font-medium text-[#9CA3AF] hover:bg-[#1C1C1C] hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#262626]';

const darkSwal = Swal.mixin({
  background: '#1A1A1A',
  color: '#F9FAFB',
  buttonsStyling: false,
});

const toastMixin = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  background: '#1A1A1A',
  color: '#F9FAFB',
  customClass: {
    popup: 'rounded-lg! border! border-[#262626]! shadow-lg!',
    title: 'text-xs! font-medium! text-[#F9FAFB]!',
    timerProgressBar: 'bg-white/20!',
  },
  didOpen: (toastEl) => {
    toastEl.onmouseenter = Swal.stopTimer;
    toastEl.onmouseleave = Swal.resumeTimer;
    toastEl.onclick = () => Swal.close();
  },
});

export function showSuccessToast(message: string) {
  return toastMixin.fire({
    icon: 'success',
    title: message,
    iconColor: '#10B981',
  });
}

export function showErrorToast(message: string) {
  return toastMixin.fire({
    icon: 'error',
    title: message,
    iconColor: '#F43F5E',
  });
}

export function showWarningToast(message: string) {
  return toastMixin.fire({
    icon: 'warning',
    title: message,
    iconColor: '#F59E0B',
  });
}

export async function showConfirmDialog(options: {
  title: string;
  text: string;
  confirmButtonText?: string;
  cancelButtonText?: string;
  isDestructive?: boolean;
}): Promise<boolean> {
  const result = await darkSwal.fire({
    title: options.title,
    text: options.text,
    icon: 'warning',
    iconColor: options.isDestructive ? '#F43F5E' : '#F59E0B',
    showCancelButton: true,
    reverseButtons: true,
    confirmButtonText: options.confirmButtonText || 'Confirmar',
    cancelButtonText: options.cancelButtonText || 'Cancelar',
    customClass: {
      popup: BASE_POPUP_CLASS,
      title: 'text-lg! font-semibold! text-[#F9FAFB]!',
      htmlContainer: 'text-sm! text-[#9CA3AF]!',
      actions: 'gap-2',
      confirmButton: options.isDestructive ? coralButton : emeraldButton,
      cancelButton,
    },
  });

  return result.isConfirmed;
}

export async function showErrorDialog(title: string, message: string) {
  return darkSwal.fire({
    title,
    text: message,
    icon: 'error',
    iconColor: '#F43F5E',
    confirmButtonText: 'Entendido',
    customClass: {
      popup: BASE_POPUP_CLASS,
      title: 'text-lg! font-semibold! text-[#F9FAFB]!',
      htmlContainer: 'text-sm! text-[#9CA3AF]!',
      confirmButton: emeraldButton,
    },
  });
}
