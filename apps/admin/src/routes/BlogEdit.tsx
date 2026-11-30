import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminHeader } from '../components/AdminHeader';
import { BlogPost } from '../types/blog';
import { loadBlogsFromStorage, saveBlogsToStorage, INITIAL_BLOGS } from '../data/initialBlogs';
import { BlogApiService } from '../services/blogApi';
import {
  BookOpen,
  Camera,
  Calendar,
  Clock,
  Check,
  ChevronDown,
  X,
  FileText,
  Sparkles,
  ArrowLeft,
  Trash2,
  Copy,
  ExternalLink,
  Upload,
} from 'lucide-react';

export const BlogEdit: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id || id === 'new';

  const [blogs, setBlogs] = useState<BlogPost[]>(() => loadBlogsFromStorage());

  // Find existing blog or default empty
  const existingBlog = !isNew
    ? blogs.find((b) => b.id === id || b.slug === id) || INITIAL_BLOGS[0]
    : null;

  // Helper: auto calculate read time from words (~200 wpm)
  const calculateAutoReadTime = (content: string, excerpt: string, title: string) => {
    const combined = `${title} ${excerpt} ${content}`;
    const words = combined.trim().split(/\s+/).filter(Boolean).length;
    const mins = Math.max(1, Math.ceil(words / 200));
    return {
      formatted: `${mins} ${mins === 1 ? 'Min' : 'Mins'} to Read`,
      words,
    };
  };

  // Helper: format ISO datetime-local to human readable date & time (e.g. 28 Nov 2026, 06:30 PM)
  const formatScheduledDateTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return isoString;
    }
  };

  // Helper: convert date string to YYYY-MM-DD for date input
  const toDateInputValue = (dateString?: string) => {
    if (!dateString) return new Date().toISOString().slice(0, 10);
    const parsed = new Date(dateString);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
    return new Date().toISOString().slice(0, 10);
  };

  const initialContent = existingBlog ? existingBlog.content.join('\n\n') : '';
  const initialExcerpt = existingBlog ? existingBlog.excerpt : '';
  const initialTitle = existingBlog ? existingBlog.title : '';
  const initialRead = calculateAutoReadTime(initialContent, initialExcerpt, initialTitle);

  // Form State
  const [formData, setFormData] = useState({
    title: initialTitle,
    slug: existingBlog ? existingBlog.slug : '',
    category: existingBlog ? existingBlog.category : ('Numerology' as BlogPost['category']),
    status: existingBlog ? existingBlog.status : ('Published' as BlogPost['status']),
    author: existingBlog ? existingBlog.author : 'Teejaswinni',
    date: existingBlog
      ? existingBlog.date
      : new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
    publishDateInput: toDateInputValue(existingBlog?.date),
    scheduledAt:
      existingBlog?.scheduledAt ||
      new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    readTime: existingBlog?.readTime || initialRead.formatted,
    autoReadTimeWords: initialRead.words,
    image: existingBlog
      ? existingBlog.image
      : '/images/blogs/blogs-cards-images/blog-image-1.webp',
    innerImage:
      existingBlog?.innerImage ||
      '/images/blogs/blogs-inner-page/blog-slug-image.webp',
    excerpt: initialExcerpt,
    contentString: initialContent,
    featured: existingBlog ? !!existingBlog.featured : false,
    tagsString: existingBlog ? existingBlog.tags?.join(', ') || '' : 'Numerology, Guidance',
  });

  const [isSaved, setIsSaved] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync from PostgreSQL database if editing an existing article
  useEffect(() => {
    if (!isNew && id) {
      BlogApiService.getBlog(id).then((fetched) => {
        if (fetched) {
          const contentText = fetched.content.join('\n\n');
          const { formatted, words } = calculateAutoReadTime(
            contentText,
            fetched.excerpt,
            fetched.title
          );
          setFormData({
            title: fetched.title,
            slug: fetched.slug,
            category: fetched.category,
            status: fetched.status,
            author: fetched.author,
            date: fetched.date,
            publishDateInput: toDateInputValue(fetched.date),
            scheduledAt:
              fetched.scheduledAt ||
              new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
            readTime: fetched.readTime || formatted,
            autoReadTimeWords: words,
            image: fetched.image,
            innerImage:
              fetched.innerImage ||
              '/images/blogs/blogs-inner-page/blog-slug-image.webp',
            excerpt: fetched.excerpt,
            contentString: contentText,
            featured: !!fetched.featured,
            tagsString: fetched.tags?.join(', ') || '',
          });
        }
      });
    }
  }, [id, isNew]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const slugify = (text: string) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'title') {
        if (isNew || !prev.slug) {
          next.slug = slugify(value);
        }
        const { formatted, words } = calculateAutoReadTime(
          next.contentString,
          next.excerpt,
          value
        );
        next.readTime = formatted;
        next.autoReadTimeWords = words;
      }
      return next;
    });
    setIsSaved(false);
  };

  // Helper: Compress/resize image file from device to prevent quota and payload errors
  const compressImageFile = (file: File, maxDim = 1200, quality = 0.85): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(e.target?.result as string);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => resolve(e.target?.result as string);
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  // Device Card Cover Image Upload
  const handleDeviceCardImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file');
      return;
    }

    try {
      const compressedDataUrl = await compressImageFile(file, 1000, 0.85);
      setFormData((prev) => ({
        ...prev,
        image: compressedDataUrl,
      }));
      setIsSaved(false);
      showToast(`Loaded Card Image "${file.name}"!`);
    } catch {
      showToast('Failed to process image');
    }
  };

  // Device Inner Blog Banner Upload
  const handleDeviceInnerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file');
      return;
    }

    try {
      const compressedDataUrl = await compressImageFile(file, 1400, 0.85);
      setFormData((prev) => ({
        ...prev,
        innerImage: compressedDataUrl,
      }));
      setIsSaved(false);
      showToast(`Loaded Inner Banner Image "${file.name}"!`);
    } catch {
      showToast('Failed to process image');
    }
  };

  // Content change with auto read-time
  const handleContentChange = (contentVal: string) => {
    const { formatted, words } = calculateAutoReadTime(
      contentVal,
      formData.excerpt,
      formData.title
    );
    setFormData((prev) => ({
      ...prev,
      contentString: contentVal,
      readTime: formatted,
      autoReadTimeWords: words,
    }));
    setIsSaved(false);
  };

  // Excerpt change with auto read-time
  const handleExcerptChange = (excerptVal: string) => {
    const { formatted, words } = calculateAutoReadTime(
      formData.contentString,
      excerptVal,
      formData.title
    );
    setFormData((prev) => ({
      ...prev,
      excerpt: excerptVal,
      readTime: formatted,
      autoReadTimeWords: words,
    }));
    setIsSaved(false);
  };

  const handleSave = async (e?: React.FormEvent, forceStatus?: BlogPost['status']) => {
    if (e) e.preventDefault();

    if (!formData.title.trim()) {
      showToast('Article title is required!');
      return;
    }

    const targetStatus = forceStatus || formData.status;

    if (targetStatus === 'Scheduled' && !formData.scheduledAt) {
      showToast('Please specify the scheduled date & time');
      return;
    }

    const contentParagraphs = formData.contentString
      .split('\n\n')
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const tagsArray = formData.tagsString
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const finalSlug = formData.slug.trim() || slugify(formData.title);

    // Compute accurate read time
    const { formatted: finalReadTime } = calculateAutoReadTime(
      formData.contentString,
      formData.excerpt,
      formData.title
    );

    let updatedList: BlogPost[];

    if (!isNew && existingBlog) {
      const updatedFields: Partial<BlogPost> = {
        title: formData.title.trim(),
        slug: finalSlug,
        category: formData.category,
        status: targetStatus,
        author: formData.author.trim() || 'Teejaswinni',
        date: formData.date,
        scheduledAt: targetStatus === 'Scheduled' ? formData.scheduledAt : undefined,
        readTime: formData.readTime.trim() || finalReadTime,
        image: formData.image.trim() || '/admin-logo.jpg',
        innerImage:
          formData.innerImage.trim() ||
          '/images/blogs/blogs-inner-page/blog-slug-image.webp',
        excerpt: formData.excerpt.trim(),
        featured: formData.featured,
        content: contentParagraphs.length > 0 ? contentParagraphs : ['No content provided.'],
        tags: tagsArray,
      };

      try {
        const saved = await BlogApiService.updateBlog(existingBlog.id, updatedFields);
        updatedList = blogs.map((item) =>
          item.id === existingBlog.id ? saved : item
        );
        setBlogs(updatedList);
        saveBlogsToStorage(updatedList);
        setIsSaved(true);

        showToast(
          targetStatus === 'Scheduled'
            ? `Scheduled "${formData.title}" in database for ${formatScheduledDateTime(formData.scheduledAt)}!`
            : `Updated "${formData.title}" in database!`
        );
      } catch (err: any) {
        showToast(err.message || 'Failed to update article');
        return;
      }
    } else {
      const newId = `BLOG-${101 + blogs.length}`;
      const newPost: BlogPost = {
        id: newId,
        title: formData.title.trim(),
        slug: finalSlug,
        category: formData.category,
        status: targetStatus,
        author: formData.author.trim() || 'Teejaswinni',
        date: formData.date,
        scheduledAt: targetStatus === 'Scheduled' ? formData.scheduledAt : undefined,
        readTime: formData.readTime.trim() || finalReadTime,
        image: formData.image.trim() || '/admin-logo.jpg',
        innerImage:
          formData.innerImage.trim() ||
          '/images/blogs/blogs-inner-page/blog-slug-image.webp',
        views: 0,
        featured: formData.featured,
        excerpt:
          formData.excerpt.trim() ||
          'A comprehensive article delving into numerology, cosmic synchronicity, and life path guidance.',
        content: contentParagraphs.length > 0 ? contentParagraphs : ['New article draft.'],
        tags: tagsArray,
      };

      try {
        const saved = await BlogApiService.createBlog(newPost);
        updatedList = [saved, ...blogs];
        setBlogs(updatedList);
        saveBlogsToStorage(updatedList);
        setIsSaved(true);

        showToast(
          targetStatus === 'Scheduled'
            ? `Scheduled "${newPost.title}" in database for ${formatScheduledDateTime(newPost.scheduledAt)}!`
            : `Created "${newPost.title}" in database!`
        );
      } catch (err: any) {
        showToast(err.message || 'Failed to create article');
        return;
      }
    }

    setTimeout(() => {
      navigate('/blogs');
    }, 1000);
  };

  // Image Presets
  const imagePresets = [
    '/images/blogs/blogs-cards-images/blog-image-1.webp',
    '/images/blogs/blogs-cards-images/blog-image-2.webp',
    '/images/blogs/blogs-cards-images/blog-image-3.webp',
    '/images/blogs/blogs-cards-images/blog-image-4.webp',
    '/images/blogs/blogs-cards-images/blog-image-5.webp',
    '/images/blogs/blogs-cards-images/blog-image-6.webp',
  ];

  return (
    <div
      className="min-h-screen text-[#f3eefb] flex p-[clamp(0.625rem,0.4rem_+_1vw,1.75rem)] gap-[clamp(0.75rem,0.5rem_+_0.8vw,1.375rem)] relative overflow-x-hidden selection:bg-[#fdd9a3] selection:text-[#3a2468]"
      style={{
        backgroundImage:
          'linear-gradient(115deg, rgb(34, 28, 85) 0%, rgb(44, 32, 88) 40%, rgb(59, 36, 82) 100%)',
      }}
    >
      {/* 1. Sidebar */}
      <AdminSidebar />

      {/* 2. Main Content Wrapper */}
      <div className="flex-1 flex flex-col gap-[clamp(1.5rem,1.2rem_+_1vw,2.5rem)] min-w-0 max-w-[1281px] w-full mx-auto">
        {/* Floating Header */}
        <AdminHeader
          title="Blogs"
          breadcrumb={isNew ? 'New Article' : `${formData.title.slice(0, 24)}... / Edit`}
          breadcrumbLink="/blogs"
        />

        {/* Main Content Area */}
        <main className="space-y-5 pb-16 min-w-0 w-full">
          {/* Back Navigation Link */}
          <div>
            <Link
              to="/blogs"
              className="inline-flex items-center gap-1.5 text-[13.5px] font-bold tracking-[1.5px] uppercase text-[#f3eefb] hover:text-[#fdd9a3] transition-colors group cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              <span>BACK TO ARTICLES</span>
            </Link>
          </div>

          {/* Heading */}
          <div>
            <h1 className="font-serif text-[clamp(1.75rem,1.5rem_+_1vw,2.25rem)] text-[#f7d2a0] font-normal leading-tight">
              {isNew ? 'Write new article' : 'Edit article'}
            </h1>
            <p className="text-[14.5px] text-[#b9addb] mt-1">
              {isNew
                ? 'Create and format an insightful spiritual piece for your academy readers.'
                : `Editing "${formData.title}". Updates appear across the blog catalog immediately.`}
            </p>
          </div>

          {/* 2-Column Responsive Layout */}
          <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-5 items-start min-w-0">
            {/* LEFT COLUMN: Main Editorial Content */}
            <div className="space-y-5 min-w-0">
              {/* Card 1: Article Identity */}
              <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-5 space-y-4 shadow-[0_4px_24px_rgba(0,0,0,0.18)]">
                <h2 className="font-serif text-[20px] text-[#f7d2a0] font-normal leading-tight flex items-center gap-2.5">
                  <span className="text-[#fdd9a3]">
                    <FileText className="w-5 h-5" />
                  </span>
                  <span>Article details</span>
                </h2>

                {/* Title */}
                <div>
                  <label className="block text-[14px] text-[#f3eefb] mb-1.5 font-medium">
                    Title<span className="text-[#ff5a5a]"> *</span>
                  </label>
                  <input
                    type="text"
                    name="title"
                    required
                    value={formData.title}
                    onChange={handleInputChange}
                    placeholder="e.g. Master Numbers: Unlocking 11, 22, and 33"
                    className="w-full h-[46px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[16px] font-serif text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] transition-all"
                  />
                </div>

                {/* Slug & Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[14px] text-[#f3eefb] mb-1.5 font-medium">
                      URL Slug
                    </label>
                    <input
                      type="text"
                      name="slug"
                      value={formData.slug}
                      onChange={handleInputChange}
                      placeholder="master-numbers-unlocking-11-22-33"
                      className="w-full h-[46px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[13.5px] font-mono text-[#fdd9a3] focus:outline-none focus:border-[#fdd9a3] transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[14px] text-[#f3eefb] mb-1.5 font-medium">
                      Category<span className="text-[#ff5a5a]"> *</span>
                    </label>
                    <div className="relative">
                      <select
                        name="category"
                        value={formData.category}
                        onChange={handleInputChange}
                        className="w-full h-[46px] pl-3.5 pr-8 rounded-[10px] bg-[#1d1238] border border-white/[0.14] text-[14px] text-[#f3eefb] appearance-none focus:outline-none focus:border-[#fdd9a3] transition-all cursor-pointer"
                      >
                        <option value="Numerology">Numerology</option>
                        <option value="Astrology">Astrology</option>
                        <option value="Bhrigu Nandi Astrology">Bhrigu Nandi Astrology</option>
                        <option value="Manifestation">Manifestation</option>
                        <option value="Remedies & Crystals">Remedies &amp; Crystals</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Excerpt */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[14px] text-[#f3eefb] font-medium">
                      Short Excerpt / Summary<span className="text-[#ff5a5a]"> *</span>
                    </label>
                    <span className="text-xs text-[#b9addb]">Shown on cards &amp; previews</span>
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={formData.excerpt}
                    onChange={(e) => handleExcerptChange(e.target.value)}
                    placeholder="Short summary displayed on cards and previews..."
                    className="w-full p-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[14px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] transition-all leading-relaxed"
                  />
                </div>

                {/* Content */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[14px] text-[#f3eefb] font-medium">
                      Article Body (Paragraphs)
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#3fd07a] font-medium flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        <span>{formData.autoReadTimeWords} words typed</span>
                      </span>
                      <span className="text-xs text-[#b9addb]">• Separate with blank lines</span>
                    </div>
                  </div>
                  <textarea
                    rows={12}
                    required
                    value={formData.contentString}
                    onChange={(e) => handleContentChange(e.target.value)}
                    placeholder="Write your article paragraphs here. Double line break creates a new paragraph..."
                    className="w-full p-4 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[14.5px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] transition-all leading-relaxed font-sans"
                  />
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-[14px] text-[#f3eefb] mb-1.5 font-medium">
                    Topic Tags (Comma-separated)
                  </label>
                  <input
                    type="text"
                    name="tagsString"
                    value={formData.tagsString}
                    onChange={handleInputChange}
                    placeholder="Numerology, Cosmic Cycles, Guidance"
                    className="w-full h-[46px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[14px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] transition-all"
                  />
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: Media & Publication Controls */}
            <div className="space-y-5 min-w-0">
              {/* Card 1: Cover Image (Listing Card Thumbnail) */}
              <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.18)]">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-serif text-[18px] text-[#f7d2a0] font-normal leading-tight flex items-center gap-2">
                    <span className="text-[#fdd9a3]">
                      <Camera className="w-5 h-5" />
                    </span>
                    <span>1. Card Cover Image</span>
                  </h2>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#fdd9a3]/15 text-[#fdd9a3] font-medium border border-[#fdd9a3]/30">
                    Listing Card (~2:1)
                  </span>
                </div>
                <p className="text-[12px] text-[#b9addb] mb-3">
                  Shown in the blog listing cards, grid archive, and overview previews.
                </p>

                {/* Image Live Preview */}
                <div className="relative h-44 rounded-xl overflow-hidden mb-3.5 bg-[#180f33] border border-white/10">
                  <img
                    src={formData.image}
                    alt="Card Preview"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.dataset.fallback) {
                        target.dataset.fallback = 'true';
                        target.src = '/admin-logo.jpg';
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Device Upload Button */}
                <div className="space-y-2 mb-3">
                  <label className="h-10 px-4 rounded-xl border border-[#fdd9a3] bg-[#fdd9a3]/10 text-[#fdd9a3] hover:bg-[#fdd9a3]/20 text-[13px] font-medium flex items-center justify-center gap-2 cursor-pointer transition-all w-full">
                    <Upload className="w-4 h-4" />
                    <span>Upload Card Image from device</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleDeviceCardImageUpload}
                    />
                  </label>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[12.5px] text-[#b9addb]">Or enter image URL / path</label>
                  <input
                    type="text"
                    name="image"
                    value={formData.image}
                    onChange={handleInputChange}
                    placeholder="/images/blogs/blogs-cards-images/blog-image-1.webp"
                    className="w-full h-10 px-3 rounded-lg bg-white/[0.08] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>

                {/* Quick Presets */}
                <div className="mt-4 pt-3 border-t border-white/10">
                  <p className="text-xs text-[#b9addb] mb-2 font-medium">Quick cover presets:</p>
                  <div className="grid grid-cols-6 gap-1.5">
                    {imagePresets.map((preset, index) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, image: preset });
                          setIsSaved(false);
                        }}
                        className={`h-10 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                          formData.image === preset
                            ? 'border-[#fdd9a3] scale-105 shadow-md'
                            : 'border-white/10 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={preset} alt={`Preset ${index + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Card 1b: Inner Blog Header Banner */}
              <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.18)]">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-serif text-[18px] text-[#f7d2a0] font-normal leading-tight flex items-center gap-2">
                    <span className="text-[#fdd9a3]">
                      <BookOpen className="w-5 h-5" />
                    </span>
                    <span>2. Inner Blog Header Banner</span>
                  </h2>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#fdd9a3]/15 text-[#fdd9a3] font-medium border border-[#fdd9a3]/30">
                    Header Banner (~2.5:1)
                  </span>
                </div>
                <p className="text-[12px] text-[#b9addb] mb-3">
                  Shown as the wide panoramic hero banner at the top of the individual article reading page.
                </p>

                {/* Panoramic Banner Live Preview */}
                <div className="relative aspect-[2.5/1] rounded-xl overflow-hidden mb-3.5 bg-[#180f33] border border-white/10">
                  <img
                    src={formData.innerImage || '/images/blogs/blogs-inner-page/blog-slug-image.webp'}
                    alt="Inner Header Banner Preview"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.dataset.fallback) {
                        target.dataset.fallback = 'true';
                        target.src = '/admin-logo.jpg';
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Device Upload Button */}
                <div className="space-y-2 mb-3">
                  <label className="h-10 px-4 rounded-xl border border-[#fdd9a3] bg-[#fdd9a3]/10 text-[#fdd9a3] hover:bg-[#fdd9a3]/20 text-[13px] font-medium flex items-center justify-center gap-2 cursor-pointer transition-all w-full">
                    <Upload className="w-4 h-4" />
                    <span>Upload Inner Banner from device</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleDeviceInnerImageUpload}
                    />
                  </label>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[12.5px] text-[#b9addb]">Or enter banner URL / path</label>
                  <input
                    type="text"
                    name="innerImage"
                    value={formData.innerImage}
                    onChange={handleInputChange}
                    placeholder="/images/blogs/blogs-inner-page/blog-slug-image.webp"
                    className="w-full h-10 px-3 rounded-lg bg-white/[0.08] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>

                {/* Quick Helper / Reset */}
                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#b9addb]">
                  <span>Default fallback:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setFormData({
                        ...formData,
                        innerImage: '/images/blogs/blogs-inner-page/blog-slug-image.webp',
                      });
                      setIsSaved(false);
                    }}
                    className="text-[#fdd9a3] hover:underline cursor-pointer"
                  >
                    Reset to default banner
                  </button>
                </div>
              </section>

              {/* Card 2: Publication Status & Metadata */}
              <section className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.18)] space-y-4">
                <h2 className="font-serif text-[20px] text-[#f7d2a0] font-normal leading-tight flex items-center gap-2.5">
                  <span className="text-[#fdd9a3]">
                    <Clock className="w-5 h-5" />
                  </span>
                  <span>Publication settings</span>
                </h2>

                {/* Status Selection */}
                <div>
                  <label className="block text-[13.5px] text-[#f3eefb] mb-1.5 font-medium">
                    Publication Status
                  </label>
                  <div className="relative">
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className="w-full h-[44px] pl-3.5 pr-8 rounded-[10px] bg-[#1d1238] border border-white/[0.14] text-[14px] text-[#f3eefb] appearance-none focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                    >
                      <option value="Published">Published (Public)</option>
                      <option value="Scheduled">Scheduled (Queue for specific date &amp; time)</option>
                      <option value="Draft">Draft (Internal)</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#b9addb] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Accurate Publish Date */}
                <div>
                  <label className="block text-[13.5px] text-[#f3eefb] mb-1.5 font-medium">
                    Accurate Publish Date
                  </label>
                  <input
                    type="date"
                    value={formData.publishDateInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      const d = new Date(val);
                      const formatted = !isNaN(d.getTime())
                        ? d.toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : formData.date;
                      setFormData({
                        ...formData,
                        publishDateInput: val,
                        date: formatted,
                      });
                      setIsSaved(false);
                    }}
                    className="w-full h-[44px] px-3.5 rounded-[10px] bg-[#1d1238] border border-white/[0.14] text-[14px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] [color-scheme:dark]"
                  />
                  <p className="text-xs text-[#b9addb] mt-1">
                    Display date: <span className="text-[#fdd9a3] font-medium">{formData.date}</span>
                  </p>
                </div>

                {/* SCHEDULED DATE & TIME (Prominently displayed when status === 'Scheduled') */}
                {formData.status === 'Scheduled' && (
                  <div className="p-4 rounded-xl bg-blue-500/15 border border-blue-400/30 space-y-2 animate-in fade-in">
                    <div className="flex items-center gap-2 text-blue-200">
                      <Clock className="w-4 h-4 text-blue-300" />
                      <label className="text-[13px] font-semibold">
                        Schedule Publication Date &amp; Time *
                      </label>
                    </div>
                    <input
                      type="datetime-local"
                      required={formData.status === 'Scheduled'}
                      value={formData.scheduledAt}
                      onChange={(e) => {
                        setFormData({ ...formData, scheduledAt: e.target.value });
                        setIsSaved(false);
                      }}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#140c2e] border border-blue-400/40 text-[14px] font-medium text-white focus:outline-none focus:border-[#fdd9a3] [color-scheme:dark]"
                    />
                    {formData.scheduledAt && (
                      <p className="text-[12px] text-blue-200/90 flex items-center gap-1.5 pt-0.5">
                        <span>Article will go live on:</span>
                        <strong className="text-white font-semibold underline decoration-blue-400">
                          {formatScheduledDateTime(formData.scheduledAt)}
                        </strong>
                      </p>
                    )}
                  </div>
                )}

                {/* Author */}
                <div>
                  <label className="block text-[13.5px] text-[#f3eefb] mb-1.5 font-medium">
                    Author
                  </label>
                  <input
                    type="text"
                    name="author"
                    value={formData.author}
                    onChange={handleInputChange}
                    className="w-full h-[44px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[14px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>

                {/* Read Time with Auto-Calculation Badge */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[13.5px] text-[#f3eefb] font-medium">
                      Read Time
                    </label>
                    <span className="text-[11.5px] text-[#3fd07a] font-medium flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Auto-picked ({formData.autoReadTimeWords} words)</span>
                    </span>
                  </div>
                  <input
                    type="text"
                    name="readTime"
                    value={formData.readTime}
                    onChange={handleInputChange}
                    placeholder="e.g. 7 Mins to Read"
                    className="w-full h-[44px] px-3.5 rounded-[10px] bg-white/[0.08] border border-white/[0.14] text-[14px] text-[#fdd9a3] font-medium focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>

                {/* Featured Toggle */}
                <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                  <div>
                    <p className="text-[14px] text-[#f3eefb] font-medium">Featured Article</p>
                    <p className="text-xs text-[#b9addb]">Highlight on website home and blogs hero</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.featured}
                      onChange={(e) => {
                        setFormData({ ...formData, featured: e.target.checked });
                        setIsSaved(false);
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-white/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#fdd9a3]" />
                  </label>
                </div>
              </section>

              {/* Bottom Sticky Action Buttons */}
              <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-4 flex items-center justify-between gap-3">
                <span className="text-xs text-[#b9addb]">
                  {isSaved ? 'All changes saved' : 'Unsaved changes'}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/blogs')}
                    className="px-4 py-2 rounded-full border border-white/20 text-[#b9addb] hover:text-white text-[13px] cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleSave(e, 'Draft')}
                    className="px-4 py-2 rounded-full border border-[#fdd9a3] text-[#fdd9a3] hover:bg-[#fdd9a3]/10 text-[13px] font-medium cursor-pointer"
                  >
                    Save as Draft
                  </button>

                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full bg-[#fdd9a3] text-[#3a2468] font-bold text-[13px] hover:bg-[#ffd8a2] shadow-md transition-all cursor-pointer active:scale-95"
                  >
                    {formData.status === 'Scheduled'
                      ? 'Schedule Article'
                      : isNew
                      ? 'Publish Article'
                      : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </main>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#fdd9a3] text-[#3a2468] px-4 py-2.5 rounded-full font-bold text-[13px] shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3">
          <Check className="w-4 h-4 stroke-[3]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
