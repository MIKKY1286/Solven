import { useEffect, useState } from 'react';
import { FolderOpen, Download, ExternalLink, Search, FileText } from 'lucide-react';
import api from '../../services/api';
import Badge from '../../components/common/Badge';
import { LoadingSpinner, EmptyState } from '../../components/common/States';
import { formatDate } from '../../utils/formatters';

export default function StudentMaterials() {
  const [materials, setMaterials] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/materials', { params: { search, resourceType: typeFilter || undefined } })
      .then((res) => setMaterials(res.data.data || []))
      .finally(() => setLoading(false));
  }, [search, typeFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#18246A]">Learning Materials</h1>
          <p className="mt-1 text-sm text-[#6B7299]">
            Download lecture slides, PDFs, source code packages, videos, and curated references.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search materials..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="solven-input pl-9"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="solven-input w-36"
          >
            <option value="">All Types</option>
            <option value="pdf">PDF</option>
            <option value="document">Document</option>
            <option value="code">Source Code</option>
            <option value="zip">ZIP Archive</option>
            <option value="video">Video</option>
            <option value="image">Image</option>
            <option value="link">External Link</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : materials.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No learning materials yet"
          description="Resources uploaded by your instructors will appear here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {materials.map((m) => {
            const targetUrl = m.fileUrl || m.externalUrl;
            return (
              <div key={m._id} className="solven-card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="emerald">{m.resourceType.toUpperCase()}</Badge>
                    <span className="text-[11px] text-[#6B7299]">{formatDate(m.createdAt)}</span>
                  </div>
                  <h3 className="mt-3 flex items-start gap-2 font-heading text-base font-bold text-[#18246A]">
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#2B44CC]" />
                    <span>{m.title}</span>
                  </h3>
                  {m.description && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#6B7299]">{m.description}</p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#E1E5FA] pt-3">
                  <span className="text-[11px] text-[#6B7299]">{m.cohort?.name}</span>
                  {targetUrl && (
                    <a
                      href={targetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2B44CC] hover:underline"
                    >
                      {m.fileUrl ? (
                        <>
                          <Download className="h-3.5 w-3.5" /> Download
                        </>
                      ) : (
                        <>
                          <ExternalLink className="h-3.5 w-3.5" /> Open Link
                        </>
                      )}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
