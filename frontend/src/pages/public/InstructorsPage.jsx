import { Globe } from 'lucide-react';
import { LinkedInIcon, GithubIcon } from '../../components/common/BrandIcons';
import { usePublicData } from '../../hooks/usePublicData';
import { Avatar, LoadingSpinner, EmptyState, ErrorState } from '../../components/common/States';
import Badge from '../../components/common/Badge';

export default function InstructorsPage() {
  const { data, loading, error, refetch } = usePublicData();
  const instructors = data?.instructors || [];

  return (
    <div>
      <section className="bg-[#18246A] py-20 text-white">
        <div className="solven-container">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#F05A1F]">
            Our Instructors
          </p>
          <h1 className="mt-3 max-w-3xl font-heading text-4xl font-extrabold text-white">
            Guided by experienced engineers dedicated to your growth.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300">
            SOLVENN instructors lead live cohort classes, review assignments line by line, and mentor
            students on real-world software practices.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="solven-container">
          {loading ? (
            <LoadingSpinner />
          ) : error ? (
            <ErrorState message={error} onRetry={refetch} />
          ) : instructors.length === 0 ? (
            <EmptyState
              title="Faculty profiles coming soon"
              description="Only published instructor profiles approved by SOLVENN administration are displayed publicly."
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {instructors.map((inst) => (
                <div key={inst._id} className="solven-card flex flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center gap-4">
                      <Avatar src={inst.avatarUrl} name={inst.fullName} size="lg" />
                      <div>
                        <h2 className="font-heading text-lg font-bold text-[#18246A]">
                          {inst.fullName}
                        </h2>
                        <p className="text-xs font-semibold text-[#2B44CC]">
                          {inst.professionalTitle}
                        </p>
                        {inst.yearsExperience > 0 && (
                          <p className="mt-0.5 text-[11px] text-[#6B7299]">
                            {inst.yearsExperience}+ years industry experience
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-[#3B4266]">{inst.bio}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {(inst.expertise || []).map((skill) => (
                        <Badge key={skill} tone="slate">{skill}</Badge>
                      ))}
                    </div>
                  </div>

                  {(inst.linkedinUrl || inst.githubUrl || inst.portfolioUrl) && (
                    <div className="mt-5 flex items-center gap-3 border-t border-[#E1E5FA] pt-4 text-xs font-medium text-[#6B7299]">
                      {inst.linkedinUrl && (
                        <a href={inst.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 transition hover:text-[#0A66C2]">
                          <LinkedInIcon className="h-3.5 w-3.5" /> LinkedIn
                        </a>
                      )}
                      {inst.githubUrl && (
                        <a href={inst.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 transition hover:text-[#181717]">
                          <GithubIcon className="h-3.5 w-3.5" /> GitHub
                        </a>
                      )}
                      {inst.portfolioUrl && (
                        <a href={inst.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-[#2B44CC]">
                          <Globe className="h-3.5 w-3.5" /> Website
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
