import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { usePublicData } from '../../hooks/usePublicData';
import { LoadingSpinner, ErrorState } from '../../components/common/States';

export default function FaqsPage() {
  const { data, loading, error, refetch } = usePublicData();
  const [openIdx, setOpenIdx] = useState(0);
  const faqs = data?.faqs || [];

  return (
    <div>
      <section className="bg-[#18246A] py-20 text-white">
        <div className="solven-container">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#F05A1F]">Support & Admissions</p>
          <h1 className="mt-3 font-heading text-4xl font-extrabold text-white">
            Frequently Asked Questions
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300">
            Clear answers on admissions, tuition payments, live classes, assignments, and certification.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="solven-container max-w-3xl">
          {loading ? (
            <LoadingSpinner />
          ) : error ? (
            <ErrorState message={error} onRetry={refetch} />
          ) : (
            <div className="divide-y divide-[#E1E5FA] rounded-xl border border-[#E1E5FA] bg-white shadow-card">
              {faqs.map((faq, idx) => (
                <div key={faq._id || idx}>
                  <button
                    onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <div>
                      {faq.category && (
                        <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#2B44CC]">
                          {faq.category}
                        </span>
                      )}
                      <span className="font-heading text-base font-bold text-[#18246A]">
                        {faq.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#6B7299] transition-transform ${
                        openIdx === idx ? 'rotate-180 text-[#2B44CC]' : ''
                      }`}
                    />
                  </button>
                  {openIdx === idx && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-[#3B4266]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="mt-10 rounded-xl border border-[#E1E5FA] bg-[#ECEFFF]/50 p-6 text-center">
            <p className="text-sm font-medium text-[#18246A]">
              Still have a question about admissions or cohort schedules?{' '}
              <Link to="/contact" className="font-bold text-[#2B44CC] underline">
                Contact our admissions team
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
