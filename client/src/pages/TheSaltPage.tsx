import { usePageContent } from "@/lib/pageContent";
import Linkify from "@/components/Linkify";
import { byManualOrder } from "@/lib/order";
import { SALT_SECTIONS, groupBySection } from "@/lib/saltSections";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

interface SaltPost {
  id: number;
  title: string;
  date: string;
  preview: string;
  body: string;
  emoji: string;
  tag: string;
  visible: boolean;
}

export default function TheSaltPage() {
  const w = usePageContent("wording");
  const { data: posts = [], isLoading } = useQuery<SaltPost[]>({
    queryKey: ["/api/salt-posts"],
    queryFn: () => fetch("/api/salt-posts").then(r => r.json()),
  });

  const [sectionName, setSectionName] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const grouped = groupBySection([...posts].sort(byManualOrder));
  const section = SALT_SECTIONS.find(s => s.name === sectionName);

  function openSection(name: string | null) {
    setSectionName(name);
    setOpenId(null);
  }

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      {/* Header banner */}
      <div className="px-4 py-4 border-b border-border shrink-0" style={{ background: "#1C3B5A" }}>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xl leading-none" aria-hidden>🧂</span>
          <h1 className="font-extrabold text-lg text-white" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
            {w.the_salt_header.title}
          </h1>
        </div>
        <p className="text-sm" style={{ color: "#1AAFCC" }}>
          {w.the_salt_header.subtitle}
        </p>
      </div>

      <div key={sectionName ?? "all"} className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-2.5">
          {isLoading && (
            <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
          )}
          {!isLoading && posts.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">No posts yet. Check back soon.</p>
          )}
          {!section && SALT_SECTIONS.filter(s => grouped[s.name]?.length).map(s => (
            <button
              key={s.name}
              type="button"
              data-testid={`salt-section-${s.name}`}
              onClick={() => openSection(s.name)}
              className="w-full min-h-[60px] flex items-center gap-3 px-4 py-3 text-left bg-card border border-card-border rounded-xl"
            >
              <span className="text-2xl leading-none" aria-hidden>{s.emoji}</span>
              <span className="flex-1 font-bold text-base text-foreground leading-tight">{s.name}</span>
              <span
                className="text-xs font-bold px-2.5 py-0.5 rounded-full"
                style={{ background: "hsl(192 78% 90%)", color: "hsl(192 60% 22%)" }}
              >
                {grouped[s.name].length}
              </span>
              <ChevronRight className="w-5 h-5 shrink-0" style={{ color: "#1489A1" }} aria-hidden />
            </button>
          ))}

          {section && (
            <>
              <button
                type="button"
                data-testid="salt-all-sections"
                onClick={() => openSection(null)}
                className="flex items-center gap-0.5 py-2 -my-1 pr-3 text-sm font-bold"
                style={{ color: "#1489A1" }}
              >
                <ChevronLeft className="w-4 h-4" aria-hidden /> All sections
              </button>
              <h2
                className="font-extrabold text-lg text-foreground pb-1"
                style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
              >
                <span aria-hidden>{section.emoji}</span> {section.name}
              </h2>
              {(grouped[section.name] ?? []).map(post => {
                const open = openId === post.id;
                return (
                  <article
                    key={post.id}
                    data-testid={`salt-post-${post.id}`}
                    className="bg-card border border-card-border rounded-xl overflow-hidden"
                    style={open ? { borderColor: "#1AAFCC", boxShadow: "0 0 0 1px #1AAFCC" } : undefined}
                  >
                    <h3>
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setOpenId(open ? null : post.id)}
                        className="w-full min-h-[52px] flex items-center gap-3 px-4 py-3 text-left"
                      >
                        <span className="text-xl leading-none" aria-hidden>{post.emoji}</span>
                        <span className="flex-1 font-bold text-[15px] text-foreground leading-tight">{post.title}</span>
                        <ChevronDown
                          className={`w-5 h-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
                          style={{ color: "#1489A1" }}
                          aria-hidden
                        />
                      </button>
                    </h3>
                    {open && (
                      <div className="px-4 pb-4 space-y-3">
                        {post.body.split("\n\n").map((para, i) => (
                          <p key={i} className="text-sm text-foreground leading-relaxed">
                            <Linkify text={para} />
                          </p>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </>
          )}
          <div className="h-4" />
        </div>
      </div>
    </div>
  );
}
