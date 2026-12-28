import { useEffect, useState } from 'react';
import { ArrowUpRight, Layers, X } from 'lucide-react';
import type { ProjectItem } from '../data/deawContent';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  onDiscussSimilar: (project: ProjectItem) => void;
  onViewDocument: (project: ProjectItem) => void;
}

export function ProjectModal({
  project,
  onClose,
  onDiscussSimilar,
  onViewDocument,
}: ProjectModalProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-[780px] overflow-y-auto rounded-xl border border-line bg-white shadow-2xl shadow-slate-900/15"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface-elevated/95 px-6 py-4 backdrop-blur-sm">
          <div className="text-[13px] font-medium text-ink-muted">
            {project.eyebrow} <span className="mx-1.5 text-line-strong" aria-hidden="true">·</span>{' '}
            <span className={project.status === 'Ongoing' ? 'text-cyan-text' : ''}>
              {project.status === 'Ongoing' ? 'Ongoing Project' : 'Concept Case Study'}
            </span>
          </div>
          <button
            type="button"
            aria-label="Close project details"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line-strong text-ink hover:bg-surface cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative aspect-[16/9] w-full overflow-hidden bg-band">
          {!imageFailed ? (
            <img
              src={project.image}
              alt={project.imageAlt}
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className={`h-full w-full object-cover ${project.featured ? 'object-top' : 'object-center'}`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-start justify-end bg-gradient-to-br from-[#F1F5F9] to-[#E2E8F0] p-8">
              <Layers className="mb-2 h-5 w-5 text-cyan-text" aria-hidden="true" />
              <p className="font-display text-[22px] font-bold text-ink">{project.headline}</p>
            </div>
          )}
        </div>

        <div className="p-6 sm:p-8">
          <h3
            id="project-modal-title"
            className="font-display text-[28px] font-bold leading-tight tracking-[-0.03em] text-ink"
          >
            {project.title}
          </h3>
          <p className="mt-2 text-[14px] text-ink-subtle">{project.meta}</p>
          <p className="mt-5 text-[15px] leading-[1.7] text-ink-muted">{project.summary}</p>

          <div className="mt-8 grid grid-cols-1 gap-6 border-t border-line pt-6 sm:grid-cols-2">
            <div>
              <h4 className="text-[13px] font-semibold text-ink">The problem</h4>
              <p className="mt-2 text-[14px] leading-[1.65] text-ink-muted">{project.challenge}</p>
            </div>
            <div>
              <h4 className="text-[13px] font-semibold text-ink">The approach</h4>
              <p className="mt-2 text-[14px] leading-[1.65] text-ink-muted">{project.approach}</p>
            </div>
          </div>

          <div className="mt-8 border-t border-line pt-6">
            <h4 className="text-[13px] font-semibold text-ink">
              {project.status === 'Ongoing' ? 'Project focus areas' : 'Key capabilities demonstrated'}
            </h4>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {project.capabilities.map((cap) => (
                <li key={cap} className="text-[14px] text-ink-muted">
                  <span className="mr-2 text-cyan-accent" aria-hidden="true">—</span>
                  {cap}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
            <p className="text-[13px] text-ink-subtle">
              Suggested fit: <span className="font-medium text-ink">{project.packageMatch}</span>
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {project.liveUrl && (project.previewImage || project.liveUrl.toLowerCase().endsWith('.pdf')) ? (
                <button
                  type="button"
                  onClick={() => onViewDocument(project)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-cyan-accent/60 bg-white px-5 py-2.5 text-[13px] font-medium text-cyan-text whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-cyan-accent hover:bg-band cursor-pointer"
                >
                  <span>View details</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : project.liveUrl ? (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-cyan-accent/60 bg-white px-5 py-2.5 text-[13px] font-medium text-cyan-text whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-cyan-accent hover:bg-band"
                >
                  <span>View details</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => onDiscussSimilar(project)}
                className="inline-flex items-center gap-2 rounded-md bg-crimson px-5 py-2.5 text-[13px] font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-crimson-hover cursor-pointer"
              >
                <span>Discuss a similar project</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
