import Swal from 'sweetalert2';

export async function confirmAction({
  title,
  text,
  confirmButtonText = 'Confirm',
  cancelButtonText = 'Cancel',
  variant = 'primary',
}) {
  const result = await Swal.fire({
    title,
    text,
    icon: variant === 'danger' ? 'warning' : 'question',
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    confirmButtonColor: variant === 'danger' ? '#DC2626' : '#2B44CC',
    cancelButtonColor: '#6B7299',
    background: '#FFFFFF',
    color: '#182046',
    reverseButtons: true,
  });
  return result.isConfirmed;
}

export async function promptInput({ title, inputLabel, inputPlaceholder = '', confirmButtonText = 'Submit' }) {
  const result = await Swal.fire({
    title,
    input: 'textarea',
    inputLabel,
    inputPlaceholder,
    showCancelButton: true,
    confirmButtonText,
    confirmButtonColor: '#2B44CC',
    cancelButtonColor: '#6B7299',
    color: '#182046',
  });
  return result.isConfirmed ? result.value : null;
}
