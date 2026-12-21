import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-sm font-bold text-[#2B44CC]">404</p>
      <h1 className="mt-2 font-heading text-3xl font-extrabold text-[#18246A]">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-[#6B7299]">
        The SOLVENN page you requested could not be found or has moved.
      </p>
      <Link to="/" className="mt-6">
        <Button>Return to Homepage</Button>
      </Link>
    </div>
  );
}
