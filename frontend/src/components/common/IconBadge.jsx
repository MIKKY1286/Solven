export default function IconBadge({ icon: Icon, variant = 'indigo', size = 'md', className = '' }) {
  const styles = {
    indigo: 'bg-[#ECEFFF] text-[#2B44CC] ring-1 ring-[#2B44CC]/15',
    coral: 'bg-[#FFF1EB] text-[#F05A1F] ring-1 ring-[#F05A1F]/15',
    solidIndigo: 'bg-[#2B44CC] text-white shadow-sm shadow-[#2B44CC]/25',
    solidCoral: 'bg-[#F05A1F] text-white shadow-sm shadow-[#F05A1F]/25',
    dark: 'bg-[#18246A] text-white ring-1 ring-white/10',
    glass: 'bg-white/90 text-[#2B44CC] ring-1 ring-[#E1E5FA] shadow-sm',
  };

  const dims =
    size === 'sm'
      ? 'h-9 w-9 rounded-lg'
      : size === 'lg'
      ? 'h-12 w-12 rounded-2xl'
      : 'h-10 w-10 rounded-xl';

  const iconDims = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-[18px] w-[18px]';

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center ${dims} ${
        styles[variant] || styles.indigo
      } ${className}`}
    >
      {Icon && <Icon className={iconDims} strokeWidth={1.75} />}
    </div>
  );
}
