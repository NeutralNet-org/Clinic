import React from 'react';
import { Card } from '@clinic/ui-shared';

export default function BlogPage() {
  const posts = [
    {
      id: '1',
      title: '5 Tips for Maintaining Cardiovascular Health',
      excerpt: 'Learn how standard daily habits like walks, mineral-rich diets, and hydration can significantly lower heart risks.',
      date: 'July 1, 2026',
      author: 'Dr. Charles Aris',
    },
    {
      id: '2',
      title: 'Understanding Pediatric Immunization Schedules',
      excerpt: 'A comprehensive guide for parents explaining why keeping track of early child vaccinations protects against local outbreaks.',
      date: 'June 28, 2026',
      author: 'Dr. Sarah Conor',
    },
    {
      id: '3',
      title: 'Ergonomic Stretches for Office Workers',
      excerpt: 'Experiencing back pain or wrist strain? Try these quick 5-minute desk stretches to improve posture and relieve stiffness.',
      date: 'June 20, 2026',
      author: 'Dr. John Doe',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 flex flex-col gap-12">
      <div className="flex flex-col gap-4 text-center max-w-3xl mx-auto">
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Health & Wellness Blog
        </h1>
        <p className="text-lg text-slate-500 leading-relaxed">
          Stay informed with medical guides, lifestyle tips, and clinical updates authored by our healthcare experts.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-6">
        {posts.map((post) => (
          <Card key={post.id} className="flex flex-col gap-4 justify-between hover:shadow-md transition-all">
            <div className="flex flex-col gap-2">
              <span className="text-xs text-slate-400 font-semibold">{post.date} • By {post.author}</span>
              <h2 className="text-lg font-bold text-slate-900 leading-snug">{post.title}</h2>
              <p className="text-slate-500 text-sm leading-relaxed mt-2">{post.excerpt}</p>
            </div>
            <div className="text-xs text-[var(--color-primary)] font-bold uppercase tracking-wider cursor-pointer hover:underline mt-4">
              Read Article <span>→</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
