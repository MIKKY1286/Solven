import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, Search, Download } from 'lucide-react';
import api, { API_BASE_URL } from '../../services/api';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { formatDate } from '../../utils/formatters';

export default function CertificateVerifyPage() {
  const { certificateId: routeCertId } = useParams();
  const navigate = useNavigate();
  const [inputId, setInputId] = useState(routeCertId || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const verify = async (idToCheck) => {
    const clean = (idToCheck || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await api.get(`/certificates/verify/${encodeURIComponent(clean)}`);
      setResult(res.data.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Certificate ID could not be verified.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeCertId) {
      setInputId(routeCertId);
      verify(routeCertId);
    }
  }, [routeCertId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputId.trim()) return;
    navigate(`/verify/${encodeURIComponent(inputId.trim().toUpperCase())}`);
  };

  return (
    <div className="py-16">
      <div className="solven-container max-w-2xl">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#18246A] text-[#F05A1F]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-heading text-3xl font-extrabold text-[#18246A]">
            Verify a SOLVENN Certificate
          </h1>
          <p className="mt-2 text-sm text-[#6B7299]">
            Enter the unique Certificate ID printed on a SOLVENN credential to confirm authenticity.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={inputId}
            onChange={(e) => setInputId(e.target.value)}
            placeholder="e.g. SOL-CERT-2026-A1B2C3"
            className="solven-input flex-1 uppercase"
          />
          <Button type="submit" loading={loading} size="lg">
            <Search className="h-4 w-4" /> Verify
          </Button>
        </form>

        {error && (
          <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <ShieldAlert className="mx-auto h-8 w-8 text-red-600" />
            <h3 className="mt-3 font-heading text-base font-bold text-red-900">
              Verification Failed
            </h3>
            <p className="mt-1 text-sm text-red-700">{error}</p>
          </div>
        )}

        {result && (
          <div className="solven-card mt-8 overflow-hidden">
            <div
              className={`flex items-center justify-between px-6 py-4 ${
                result.valid ? 'bg-[#18246A] text-white' : 'bg-red-700 text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {result.valid ? (
                  <ShieldCheck className="h-5 w-5 text-[#F05A1F]" />
                ) : (
                  <ShieldAlert className="h-5 w-5 text-white" />
                )}
                <span className="font-heading text-sm font-bold">
                  {result.valid ? 'Official Verified Credential' : 'Certificate Revoked'}
                </span>
              </div>
              <Badge tone={result.valid ? 'emerald' : 'red'}>{result.status.toUpperCase()}</Badge>
            </div>

            <div className="space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-[#6B7299]">Graduate Name</p>
                  <p className="mt-1 font-heading text-lg font-bold text-[#18246A]">
                    {result.studentName}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-[#6B7299]">Certificate ID</p>
                  <p className="mt-1 font-mono text-sm font-bold text-[#2B44CC]">
                    {result.certificateId}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-[#6B7299]">Programme</p>
                  <p className="mt-1 text-sm font-semibold text-[#18246A]">{result.programmeName}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-[#6B7299]">Completion Date</p>
                  <p className="mt-1 text-sm font-semibold text-[#18246A]">
                    {formatDate(result.completionDate)}
                  </p>
                </div>
              </div>

              {result.valid && (
                <div className="border-t border-[#E1E5FA] pt-4">
                  <a
                    href={`${API_BASE_URL}/certificates/download/${encodeURIComponent(result.certificateId)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2B44CC] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2238B0]"
                  >
                    <Download className="h-4 w-4" /> Download Official PDF Certificate
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
