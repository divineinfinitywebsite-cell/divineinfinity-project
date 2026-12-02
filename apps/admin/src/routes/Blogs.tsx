import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminHeader } from '../components/AdminHeader';
import { BlogPost, BlogCategory, BlogStatus } from '../types/blog';
import { loadBlogsFromStorage, saveBlogsToStorage } from '../data/initialBlogs';
import { BlogApiService } from '../services/blogApi';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Check,
  X,
  BookOpen,
  Calendar,
  Clock,
  Sparkles,
  MoreHorizontal,
  TrendingUp,
  FileText,
  Copy,
  ExternalLink,
  LayoutGrid,
  List,
  Camera,
  Upload,
} from 'lucide-react';

export const Blogs: React.FC = () => {
  const navigate = useNavigate();

  // State for Blogs Catalog
  const [blogs, setBlogs] = useState<BlogPost[]>(() => loadBlogsFromStorage());

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<BlogCategory>('All');
  const [selectedStatus, setSelectedStatus] = useState<BlogStatus>('All');
  const [sortBy, setSortBy] = useState<'Newest' | 'Oldest' | 'Most Views' | 'Title A-Z'>('Newest');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Drawer / Modal States
  const [previewBlog, setPreviewBlog] = useState<BlogPost | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState<BlogPost | null>(null);
  const [deleteConfirmBlog, setDeleteConfirmBlog] = useState<BlogPost | null>(null);
  const [actionMenuBlogId, setActionMenuBlogId] = useState<string | null>(null);
  const [actionMenuPos, setActionMenuPos] = useState<{
    top: number;
    left: number;
  } | null>(null);

  useEffect(() => {
    if (!actionMenuBlogId) return;
    const closeMenu = () => {
      setActionMenuBlogId(null);
      setActionMenuPos(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', closeMenu, true);
    window.addEventListener('resize', closeMenu);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', closeMenu, true);
      window.removeEventListener('resize', closeMenu);
    };
  }, [actionMenuBlogId]);

  // Toast Notification State
  const [toast, setToast] = useState<{ message: string; type?: 'success' | 'warning' } | null>(null);

  const showToast = (message: string, type: 'success' | 'warning' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Sync to localStorage whenever blogs change
  useEffect(() => {
    saveBlogsToStorage(blogs);
  }, [blogs]);

  // Sync from PostgreSQL database on mount
  useEffect(() => {
    let mounted = true;
    BlogApiService.getAllBlogs().then((data) => {
      if (mounted && Array.isArray(data)) {
        setBlogs(data);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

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

  // Form State for Create / Edit
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    category: 'Numerology' as BlogPost['category'],
    status: 'Published' as BlogPost['status'],
    author: 'Teejaswinni',
    date: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    publishDateInput: new Date().toISOString().slice(0, 10),
    scheduledAt: '',
    readTime: '6 Mins to Read',
    autoReadTimeWords: 0,
    image: '/images/blogs/blogs-cards-images/blog-image-1.webp',
    innerImage: '/images/blogs/blogs-inner-page/blog-slug-image.webp',
    excerpt: '',
    contentString: '',
    featured: false,
    tagsString: '',
  });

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

  // Handle Card image file selection (Listing thumbnail)
  const handleDeviceCardImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file', 'warning');
      return;
    }

    try {
      const compressedDataUrl = await compressImageFile(file, 1000, 0.85);
      setFormData((prev) => ({
        ...prev,
        image: compressedDataUrl,
      }));
      showToast(`Loaded Card Image "${file.name}"!`);
    } catch {
      showToast('Failed to process image', 'warning');
    }
  };

  // Handle Inner Blog banner image file selection (Hero banner)
  const handleDeviceInnerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file', 'warning');
      return;
    }

    try {
      const compressedDataUrl = await compressImageFile(file, 1400, 0.85);
      setFormData((prev) => ({
        ...prev,
        innerImage: compressedDataUrl,
      }));
      showToast(`Loaded Inner Banner Image "${file.name}"!`);
    } catch {
      showToast('Failed to process image', 'warning');
    }
  };

  // Recalculate read time as content changes
  const updateContentAndReadTime = (newContent: string, newExcerpt = formData.excerpt, newTitle = formData.title) => {
    const { formatted, words } = calculateAutoReadTime(newContent, newExcerpt, newTitle);
    setFormData((prev) => ({
      ...prev,
      contentString: newContent,
      excerpt: newExcerpt,
      title: newTitle,
      readTime: formatted,
      autoReadTimeWords: words,
    }));
  };

  // Filtered and Sorted Blogs
  const filteredBlogs = useMemo(() => {
    return blogs
      .filter((post) => {
        // Search filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = post.title.toLowerCase().includes(q);
          const matchExcerpt = post.excerpt.toLowerCase().includes(q);
          const matchAuthor = post.author.toLowerCase().includes(q);
          const matchCategory = post.category.toLowerCase().includes(q);
          if (!matchTitle && !matchExcerpt && !matchAuthor && !matchCategory) {
            return false;
          }
        }

        // Category filter
        if (selectedCategory !== 'All' && post.category !== selectedCategory) {
          return false;
        }

        // Status filter
        if (selectedStatus !== 'All' && post.status !== selectedStatus) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'Most Views') return b.views - a.views;
        if (sortBy === 'Title A-Z') return a.title.localeCompare(b.title);
        if (sortBy === 'Oldest') return a.id.localeCompare(b.id);
        return b.id.localeCompare(a.id); // Default newest
      });
  }, [blogs, searchQuery, selectedCategory, selectedStatus, sortBy]);

  // Catalog Stats
  const totalArticles = blogs.length;
  const publishedCount = blogs.filter((b) => b.status === 'Published').length;
  const scheduledCount = blogs.filter((b) => b.status === 'Scheduled').length;
  const draftCount = blogs.filter((b) => b.status === 'Draft').length;
  const totalViews = blogs.reduce((acc, curr) => acc + (curr.views || 0), 0);

  // Slug generator helper
  const slugify = (text: string) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingBlog(null);
    const todayFormatted = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const tomorrowDateTime = new Date(Date.now() + 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 16);

    setFormData({
      title: '',
      slug: '',
      category: 'Numerology',
      status: 'Published',
      author: 'Teejaswinni',
      date: todayFormatted,
      publishDateInput: new Date().toISOString().slice(0, 10),
      scheduledAt: tomorrowDateTime,
      readTime: '5 Mins to Read',
      autoReadTimeWords: 0,
      image: '/images/blogs/blogs-cards-images/blog-image-1.webp',
      innerImage: '/images/blogs/blogs-inner-page/blog-slug-image.webp',
      excerpt: '',
      contentString: '',
      featured: false,
      tagsString: 'Numerology, Guidance, Growth',
    });
    setIsFormModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (post: BlogPost) => {
    setEditingBlog(post);
    const contentText = post.content.join('\n\n');
    const { formatted, words } = calculateAutoReadTime(contentText, post.excerpt, post.title);

    setFormData({
      title: post.title,
      slug: post.slug,
      category: post.category,
      status: post.status,
      author: post.author,
      date: post.date,
      publishDateInput: toDateInputValue(post.date),
      scheduledAt: post.scheduledAt || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      readTime: post.readTime || formatted,
      autoReadTimeWords: words,
      image: post.image,
      innerImage: post.innerImage || '/images/blogs/blogs-inner-page/blog-slug-image.webp',
      excerpt: post.excerpt,
      contentString: contentText,
      featured: !!post.featured,
      tagsString: post.tags?.join(', ') || '',
    });
    setActionMenuBlogId(null);
    setIsFormModalOpen(true);
  };

  // Save (Create or Update)
  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showToast('Article title is required', 'warning');
      return;
    }

    if (formData.status === 'Scheduled' && !formData.scheduledAt) {
      showToast('Please specify the scheduled date & time', 'warning');
      return;
    }

    const calculatedSlug = formData.slug.trim() || slugify(formData.title);
    const contentParagraphs = formData.contentString
      .split('\n\n')
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const tagsArray = formData.tagsString
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    // Compute final accurate read time
    const { formatted: finalReadTime } = calculateAutoReadTime(
      formData.contentString,
      formData.excerpt,
      formData.title
    );

    if (editingBlog) {
      // Update existing
      const updatedFields: Partial<BlogPost> = {
        title: formData.title.trim(),
        slug: calculatedSlug,
        category: formData.category,
        status: formData.status,
        author: formData.author.trim() || 'Teejaswinni',
        date: formData.date,
        scheduledAt: formData.status === 'Scheduled' ? formData.scheduledAt : undefined,
        readTime: formData.readTime.trim() || finalReadTime,
        image: formData.image.trim() || '/admin-logo.jpg',
        innerImage: formData.innerImage.trim() || '/images/blogs/blogs-inner-page/blog-slug-image.webp',
        excerpt: formData.excerpt.trim(),
        featured: formData.featured,
        content:
          contentParagraphs.length > 0
            ? contentParagraphs
            : ['No written content provided yet.'],
        tags: tagsArray,
      };

      try {
        const saved = await BlogApiService.updateBlog(editingBlog.id, updatedFields);
        setBlogs((prev) =>
          prev.map((item) => (item.id === editingBlog.id ? saved : item))
        );

        if (previewBlog && previewBlog.id === editingBlog.id) {
          setPreviewBlog(saved);
        }

        showToast(`Updated "${formData.title}" in database!`);
      } catch (err: any) {
        showToast(err.message || 'Failed to update article', 'warning');
      }
    } else {
      // Create new
      const nextId = `BLOG-${101 + blogs.length}`;
      const newPost: BlogPost = {
        id: nextId,
        title: formData.title.trim(),
        slug: calculatedSlug,
        category: formData.category,
        status: formData.status,
        author: formData.author.trim() || 'Teejaswinni',
        date: formData.date,
        scheduledAt: formData.status === 'Scheduled' ? formData.scheduledAt : undefined,
        readTime: formData.readTime.trim() || finalReadTime,
        image: formData.image.trim() || '/admin-logo.jpg',
        innerImage: formData.innerImage.trim() || '/images/blogs/blogs-inner-page/blog-slug-image.webp',
        views: 0,
        featured: formData.featured,
        excerpt:
          formData.excerpt.trim() ||
          'A comprehensive article delving into numerology, cosmic synchronicity, and life path guidance.',
        content:
          contentParagraphs.length > 0
            ? contentParagraphs
            : ['Initial draft content for this newly registered blog post.'],
        tags: tagsArray,
      };

      try {
        const saved = await BlogApiService.createBlog(newPost);
        setBlogs((prev) => [saved, ...prev.filter((b) => b.id !== saved.id)]);

        showToast(
          formData.status === 'Scheduled'
            ? `Article scheduled for ${formatScheduledDateTime(formData.scheduledAt)}!`
            : `Created "${newPost.title}" in database!`
        );
      } catch (err: any) {
        showToast(err.message || 'Failed to create article', 'warning');
      }
    }

    setIsFormModalOpen(false);
  };

  // Quick Toggle Status (Publish / Draft)
  const handleToggleStatus = (post: BlogPost) => {
    const nextStatus: BlogPost['status'] = post.status === 'Published' ? 'Draft' : 'Published';
    setBlogs((prev) =>
      prev.map((b) => (b.id === post.id ? { ...b, status: nextStatus } : b))
    );
    BlogApiService.updateBlog(post.id, { status: nextStatus });
    setActionMenuBlogId(null);
    showToast(`Marked as ${nextStatus} in database!`);
  };

  // Duplicate Blog Post
  const handleDuplicate = (post: BlogPost) => {
    const nextId = `BLOG-${101 + blogs.length}`;
    const duplicatedPost: BlogPost = {
      ...post,
      id: nextId,
      title: `${post.title} (Copy)`,
      slug: `${post.slug}-copy`,
      status: 'Draft',
      views: 0,
      date: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };
    setBlogs([duplicatedPost, ...blogs]);
    BlogApiService.createBlog(duplicatedPost);
    setActionMenuBlogId(null);
    showToast(`Duplicated into draft: "${duplicatedPost.title}"`);
  };

  // Delete Blog Post
  const handleDeleteBlog = (post: BlogPost) => {
    setBlogs((prev) => prev.filter((b) => b.id !== post.id));
    BlogApiService.deleteBlog(post.id);
    if (previewBlog && previewBlog.id === post.id) {
      setPreviewBlog(null);
    }
    setDeleteConfirmBlog(null);
    setActionMenuBlogId(null);
    showToast(`Deleted "${post.title}" from database.`);
  };

  // Category Color Badges
  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'Numerology':
        return 'bg-[#fdd9a3]/10 text-[#fdd9a3] border-[#fdd9a3]/25';
      case 'Astrology':
        return 'bg-purple-500/15 text-purple-200 border-purple-500/30';
      case 'Bhrigu Nandi Astrology':
        return 'bg-amber-500/15 text-amber-200 border-amber-500/30';
      case 'Manifestation':
        return 'bg-emerald-500/15 text-emerald-200 border-emerald-500/30';
      default:
        return 'bg-sky-500/15 text-sky-200 border-sky-500/30';
    }
  };

  return (
    <div
      className="min-h-screen text-[#f3eefb] flex p-[clamp(0.625rem,0.4rem_+_1vw,1.75rem)] gap-[clamp(0.75rem,0.5rem_+_0.8vw,1.375rem)] relative overflow-x-hidden selection:bg-[#fdd9a3] selection:text-[#3a2468]"
      style={{
        backgroundImage:
          'linear-gradient(115deg, rgb(34, 28, 85) 0%, rgb(44, 32, 88) 40%, rgb(59, 36, 82) 100%)',
      }}
    >
      {/* 1. Admin Sidebar */}
      <AdminSidebar />

      {/* 2. Main Content Wrapper */}
      <div className="flex-1 flex flex-col gap-[clamp(1.5rem,1.2rem_+_1vw,2.5rem)] min-w-0 max-w-[1281px] w-full mx-auto">
        {/* Floating Header */}
        <AdminHeader title="Blogs" />

        {/* Main Body */}
        <main className="space-y-6 pb-16 min-w-0 w-full">
          {/* Header Action Bar: Title, Excerpt & Create CTA */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-serif text-[clamp(1.75rem,1.5rem_+_1vw,2.25rem)] text-[#f7d2a0] font-normal leading-tight">
                Article &amp; Blog Management
              </h1>
              <p className="text-[14.5px] text-[#b9addb] mt-1">
                Draft, schedule, publish, edit, and track spiritual articles and readership metrics.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleOpenCreate}
                className="h-10 px-5 rounded-full bg-[#fdd9a3] text-[#3a2468] font-bold text-[13.5px] hover:bg-[#ffd8a2] shadow-[0_4px_16px_rgba(253,217,163,0.3)] transition-all flex items-center gap-2 cursor-pointer active:scale-95"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Write New Article</span>
              </button>
            </div>
          </div>

          {/* Top 4 Metric Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Card 1: Total Posts */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[#b9addb] mb-1">
                <span className="text-[12px] font-bold uppercase tracking-wider">Total Articles</span>
                <span className="p-1.5 rounded-lg bg-white/5 text-[#fdd9a3]">
                  <FileText className="w-4 h-4" />
                </span>
              </div>
              <p className="font-serif text-2xl text-[#f7d2a0] font-normal mt-1">{totalArticles}</p>
              <span className="text-[11.5px] text-[#b9addb] mt-1">
                {publishedCount} live, {scheduledCount} scheduled
              </span>
            </div>

            {/* Card 2: Published Live */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[#b9addb] mb-1">
                <span className="text-[12px] font-bold uppercase tracking-wider">Published</span>
                <span className="p-1.5 rounded-lg bg-[#3fd07a]/10 text-[#3fd07a]">
                  <Check className="w-4 h-4 stroke-[3]" />
                </span>
              </div>
              <p className="font-serif text-2xl text-[#3fd07a] font-normal mt-1">{publishedCount}</p>
              <span className="text-[11.5px] text-[#b9addb] mt-1">
                Accessible to public readers
              </span>
            </div>

            {/* Card 3: Scheduled & Queued */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[#b9addb] mb-1">
                <span className="text-[12px] font-bold uppercase tracking-wider">Scheduled</span>
                <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-300">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <p className="font-serif text-2xl text-blue-300 font-normal mt-1">{scheduledCount}</p>
              <span className="text-[11.5px] text-[#b9addb] mt-1">
                {draftCount} drafts awaiting review
              </span>
            </div>

            {/* Card 4: Total Article Views */}
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[#b9addb] mb-1">
                <span className="text-[12px] font-bold uppercase tracking-wider">Total Views</span>
                <span className="p-1.5 rounded-lg bg-white/5 text-[#fdd9a3]">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <p className="font-serif text-2xl text-[#f7d2a0] font-normal mt-1">
                {totalViews.toLocaleString('en-IN')}
              </p>
              <span className="text-[11.5px] text-[#3fd07a] mt-1">Live tracked readership</span>
            </div>
          </div>

          {/* Filters, Search Toolbar & View Switcher */}
          <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-4 space-y-3.5">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Search input */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#b9addb] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search articles by title, topic, or keyword..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 pl-10 pr-4 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13.5px] text-[#f3eefb] placeholder-[#b9addb]/60 focus:outline-none focus:border-[#fdd9a3] focus:ring-1 focus:ring-[#fdd9a3]/30 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#b9addb] hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Status and Sort Controls */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* Status Dropdown */}
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value as BlogStatus)}
                  className="h-10 px-3 rounded-xl bg-[#1d1238] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                >
                  <option value="All">All Statuses</option>
                  <option value="Published">Published only</option>
                  <option value="Scheduled">Scheduled only</option>
                  <option value="Draft">Drafts only</option>
                </select>

                {/* Sort Dropdown */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="h-10 px-3 rounded-xl bg-[#1d1238] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                >
                  <option value="Newest">Sort: Newest</option>
                  <option value="Oldest">Sort: Oldest</option>
                  <option value="Most Views">Sort: Most Reads</option>
                  <option value="Title A-Z">Sort: Title A–Z</option>
                </select>

                {/* View Switcher: Table vs Cards */}
                <div className="flex items-center rounded-xl bg-white/[0.06] border border-white/[0.1] p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      viewMode === 'table'
                        ? 'bg-[#fdd9a3] text-[#3a2468]'
                        : 'text-[#b9addb] hover:text-white'
                    }`}
                    title="Table View"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-[#fdd9a3] text-[#3a2468]'
                        : 'text-[#b9addb] hover:text-white'
                    }`}
                    title="Grid Card View"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none pt-1">
              {(
                [
                  'All',
                  'Numerology',
                  'Astrology',
                  'Bhrigu Nandi Astrology',
                  'Manifestation',
                ] as BlogCategory[]
              ).map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#fdd9a3] text-[#3a2468] border-[#fdd9a3] shadow-sm font-semibold'
                        : 'bg-white/[0.04] text-[#b9addb] border-white/[0.08] hover:text-white hover:border-white/20'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Articles Listing (Table or Grid View) */}
          {filteredBlogs.length === 0 ? (
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] p-12 text-center">
              <BookOpen className="w-12 h-12 text-[#fdd9a3]/40 mx-auto mb-3" />
              <h3 className="font-serif text-xl text-[#f7d2a0] mb-1 font-normal">
                No articles found
              </h3>
              <p className="text-[13.5px] text-[#b9addb] max-w-sm mx-auto mb-5">
                No blog posts match your current search criteria or category filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setSelectedStatus('All');
                }}
                className="px-4 py-2 rounded-full border border-[#fdd9a3] text-[#fdd9a3] text-[13px] hover:bg-[#fdd9a3]/10 transition-colors cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          ) : viewMode === 'table' ? (
            /* TABLE VIEW */
            <div className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[14px] overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13.5px]">
                  <thead>
                    <tr className="border-b border-white/[0.12] text-[11.5px] font-bold text-[#b9addb] uppercase tracking-wider bg-white/[0.02]">
                      <th className="py-3.5 px-4">Article</th>
                      <th className="py-3.5 px-3">Category</th>
                      <th className="py-3.5 px-3">Status</th>
                      <th className="py-3.5 px-3">Publish / Scheduled Date</th>
                      <th className="py-3.5 px-3">Read Time</th>
                      <th className="py-3.5 px-3">Views</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredBlogs.map((post) => (
                      <tr
                        key={post.id}
                        className="hover:bg-white/[0.04] transition-colors group cursor-default"
                      >
                        {/* Article Title & Cover Image */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-[260px]">
                            <img
                              src={post.image}
                              alt={post.title}
                              onError={(e) => {
                                const target = e.currentTarget;
                                if (!target.dataset.fallback) {
                                  target.dataset.fallback = 'true';
                                  target.src = '/admin-logo.jpg';
                                }
                              }}
                              className="w-12 h-12 rounded-lg object-cover shrink-0 border border-white/10 bg-[#221448]"
                            />
                            <div className="min-w-0">
                              <p className="font-serif text-[15.5px] text-[#f3eefb] group-hover:text-[#fdd9a3] font-normal leading-snug transition-colors line-clamp-1">
                                {post.title}
                              </p>
                              <p className="text-[12px] text-[#b9addb] line-clamp-1 mt-0.5">
                                {post.excerpt}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11.5px] font-medium border ${getCategoryBadgeClass(
                              post.category
                            )}`}
                          >
                            {post.category}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border ${
                              post.status === 'Published'
                                ? 'bg-[#3fd07a]/15 text-[#3fd07a] border-[#3fd07a]/30'
                                : post.status === 'Scheduled'
                                ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                                : 'bg-[#fdd9a3]/15 text-[#fdd9a3] border-[#fdd9a3]/30'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                post.status === 'Published'
                                  ? 'bg-[#3fd07a]'
                                  : post.status === 'Scheduled'
                                  ? 'bg-blue-400'
                                  : 'bg-[#fdd9a3]'
                              }`}
                            />
                            {post.status}
                          </span>
                        </td>

                        {/* Publish Date or Scheduled Date & Time */}
                        <td className="py-3 px-3 whitespace-nowrap text-[12.5px]">
                          {post.status === 'Scheduled' && post.scheduledAt ? (
                            <span className="text-blue-300 font-medium flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{formatScheduledDateTime(post.scheduledAt)}</span>
                            </span>
                          ) : (
                            <span className="text-[#b9addb] flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 opacity-60" />
                              <span>{post.date}</span>
                            </span>
                          )}
                        </td>

                        {/* Read Time */}
                        <td className="py-3 px-3 whitespace-nowrap text-[#b9addb] text-[12.5px]">
                          {post.readTime}
                        </td>

                        {/* Views */}
                        <td className="py-3 px-3 whitespace-nowrap font-mono text-[13px] text-[#fdd9a3]">
                          {post.views.toLocaleString('en-IN')}
                        </td>

                        {/* Action Buttons */}
                        <td className="py-3 px-4 text-right whitespace-nowrap relative">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Preview Button */}
                            <button
                              type="button"
                              onClick={() => setPreviewBlog(post)}
                              className="p-1.5 rounded-lg text-[#b9addb] hover:text-[#fdd9a3] hover:bg-white/10 transition-colors cursor-pointer"
                              title="Quick Preview"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* Edit Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(post)}
                              className="p-1.5 rounded-lg text-[#b9addb] hover:text-[#fdd9a3] hover:bg-white/10 transition-colors cursor-pointer"
                              title="Edit Article"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            {/* More Actions Dropdown Toggle */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (actionMenuBlogId === post.id) {
                                  setActionMenuBlogId(null);
                                  setActionMenuPos(null);
                                  return;
                                }
                                const rect = e.currentTarget.getBoundingClientRect();
                                const menuWidth = 192;
                                const menuHeight = 148;
                                const openUp =
                                  window.innerHeight - rect.bottom < menuHeight + 12;
                                setActionMenuBlogId(post.id);
                                setActionMenuPos({
                                  top: openUp
                                    ? Math.max(8, rect.top - menuHeight - 6)
                                    : rect.bottom + 6,
                                  left: Math.max(
                                    8,
                                    Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)
                                  ),
                                });
                              }}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                actionMenuBlogId === post.id
                                  ? 'text-[#fdd9a3] bg-white/15'
                                  : 'text-[#b9addb] hover:text-white hover:bg-white/10'
                              }`}
                              title="More options"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* GRID CARD VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredBlogs.map((post) => (
                <div
                  key={post.id}
                  className="bg-white/[0.035] backdrop-blur-md border border-white/[0.12] rounded-[16px] overflow-hidden flex flex-col justify-between hover:border-[#fdd9a3]/40 transition-all shadow-[0_4px_24px_rgba(0,0,0,0.18)] group"
                >
                  <div>
                    {/* Cover Image & Badges */}
                    <div className="relative h-44 w-full bg-[#1e1540] overflow-hidden">
                      <img
                        src={post.image}
                        alt={post.title}
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fallback) {
                            target.dataset.fallback = 'true';
                            target.src = '/admin-logo.jpg';
                          }
                        }}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border backdrop-blur-md ${getCategoryBadgeClass(
                            post.category
                          )}`}
                        >
                          {post.category}
                        </span>
                      </div>
                      <div className="absolute top-3 right-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border backdrop-blur-md ${
                            post.status === 'Published'
                              ? 'bg-[#3fd07a]/20 text-[#3fd07a] border-[#3fd07a]/40'
                              : post.status === 'Scheduled'
                              ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                              : 'bg-[#fdd9a3]/20 text-[#fdd9a3] border-[#fdd9a3]/40'
                          }`}
                        >
                          {post.status}
                        </span>
                      </div>
                    </div>

                    {/* Content Section */}
                    <div className="p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs text-[#b9addb] flex-wrap">
                        {post.status === 'Scheduled' && post.scheduledAt ? (
                          <span className="text-blue-300 font-medium flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>{formatScheduledDateTime(post.scheduledAt)}</span>
                          </span>
                        ) : (
                          <span>{post.date}</span>
                        )}
                        <span>•</span>
                        <span>{post.readTime}</span>
                        <span>•</span>
                        <span className="text-[#fdd9a3] font-mono">{post.views} views</span>
                      </div>

                      <h3 className="font-serif text-[18px] text-[#f7d2a0] leading-snug font-normal group-hover:text-[#ffd8a2] transition-colors line-clamp-2">
                        {post.title}
                      </h3>

                      <p className="text-[13px] text-[#b9addb] line-clamp-2 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Action Bar */}
                  <div className="p-4 pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewBlog(post)}
                      className="text-[12.5px] font-semibold text-[#fdd9a3] hover:text-[#ffd8a2] flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(post)}
                        className="p-1.5 rounded-lg border border-white/10 hover:border-[#fdd9a3] text-[#f3eefb] hover:text-[#fdd9a3] transition-colors cursor-pointer"
                        title="Edit Article"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteConfirmBlog(post)}
                        className="p-1.5 rounded-lg border border-white/10 hover:border-rose-400 text-rose-300 transition-colors cursor-pointer"
                        title="Delete Article"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ================= MODAL: CREATE / EDIT ARTICLE ================= */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl bg-[#201542] border border-[#fdd9a3]/30 rounded-2xl shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsFormModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#b9addb] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-2xl text-[#f7d2a0] mb-1 font-normal">
              {editingBlog ? 'Edit Blog Article' : 'Write New Article'}
            </h3>
            <p className="text-[13px] text-[#b9addb] mb-5">
              Read time is automatically calculated from your content. You can also pick a device image and schedule the publish time.
            </p>

            <form onSubmit={handleSaveForm} className="space-y-4">
              {/* Title Input */}
              <div>
                <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                  Article Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master Numbers: Unlocking 11, 22, and 33"
                  value={formData.title}
                  onChange={(e) => {
                    const newTitle = e.target.value;
                    const calculated = editingBlog ? formData.slug : slugify(newTitle);
                    updateContentAndReadTime(formData.contentString, formData.excerpt, newTitle);
                    setFormData((prev) => ({
                      ...prev,
                      title: newTitle,
                      slug: calculated,
                    }));
                  }}
                  className="w-full h-11 px-3.5 rounded-xl bg-white/[0.08] border border-white/[0.14] text-[15px] font-serif text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                />
              </div>

              {/* Slug & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    placeholder="article-url-slug"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13px] font-mono text-[#fdd9a3] focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        category: e.target.value as BlogPost['category'],
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#1d1238] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                  >
                    <option value="Numerology">Numerology</option>
                    <option value="Astrology">Astrology</option>
                    <option value="Bhrigu Nandi Astrology">Bhrigu Nandi Astrology</option>
                    <option value="Manifestation">Manifestation</option>
                    <option value="Remedies & Crystals">Remedies &amp; Crystals</option>
                  </select>
                </div>
              </div>

              {/* Status & Date of Publish */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                    Publication Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as BlogPost['status'],
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#1d1238] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] cursor-pointer"
                  >
                    <option value="Published">Published (Live)</option>
                    <option value="Scheduled">Scheduled (Queue for specific time)</option>
                    <option value="Draft">Draft (Save privately)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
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
                    }}
                    className="w-full h-10 px-3 rounded-xl bg-[#1d1238] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] [color-scheme:dark]"
                  />
                </div>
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
                    onChange={(e) => setFormData({ ...formData, scheduledAt: e.target.value })}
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

              {/* Author & Read Time (Auto-calculated indicator) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                    Author
                  </label>
                  <input
                    type="text"
                    value={formData.author}
                    onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[12px] font-semibold text-[#b9addb]">
                      Read Time
                    </label>
                    <span className="text-[11px] text-[#3fd07a] font-medium flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      <span>Auto-picked ({formData.autoReadTimeWords} words)</span>
                    </span>
                  </div>
                  <input
                    type="text"
                    value={formData.readTime}
                    onChange={(e) => setFormData({ ...formData, readTime: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13px] text-[#fdd9a3] font-medium focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>
              </div>

              {/* DUAL IMAGE UPLOAD: Card Image & Inner Blog Banner */}
              <div className="space-y-4 pt-1">
                {/* 1. Card Cover Image (Listing Thumbnail) */}
                <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.1] space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[12.5px] font-semibold text-[#fdd9a3] flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5" />
                      <span>1. Listing Card Cover Image</span>
                    </label>
                    <span className="text-[11px] text-[#b9addb]">Thumbnail on blog lists (373 × 186)</span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <label className="h-9 px-3.5 rounded-xl border border-[#fdd9a3] bg-[#fdd9a3]/10 text-[#fdd9a3] hover:bg-[#fdd9a3]/20 text-[12.5px] font-medium flex items-center justify-center gap-2 cursor-pointer transition-all shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Card Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleDeviceCardImageUpload}
                      />
                    </label>

                    <input
                      type="text"
                      value={formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      placeholder="/images/blogs/blogs-cards-images/blog-image-1.webp"
                      className="flex-1 h-9 px-3 rounded-lg bg-white/[0.08] border border-white/[0.12] text-[12px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                    />

                    <span className="w-12 h-9 rounded-lg overflow-hidden bg-[#180f33] border border-white/10 shrink-0 self-center">
                      <img
                        src={formData.image}
                        alt="Card Thumbnail"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fallback) {
                            target.dataset.fallback = 'true';
                            target.src = '/admin-logo.jpg';
                          }
                        }}
                        className="w-full h-full object-cover"
                      />
                    </span>
                  </div>
                </div>

                {/* 2. Inner Blog Hero Banner Image */}
                <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.1] space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[12.5px] font-semibold text-[#fdd9a3] flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>2. Inner Blog Header Banner</span>
                    </label>
                    <span className="text-[11px] text-[#b9addb]">Wide banner on article page (1280 × 507)</span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <label className="h-9 px-3.5 rounded-xl border border-purple-300 bg-purple-500/15 text-purple-200 hover:bg-purple-500/25 text-[12.5px] font-medium flex items-center justify-center gap-2 cursor-pointer transition-all shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Inner Banner</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleDeviceInnerImageUpload}
                      />
                    </label>

                    <input
                      type="text"
                      value={formData.innerImage}
                      onChange={(e) => setFormData({ ...formData, innerImage: e.target.value })}
                      placeholder="/images/blogs/blogs-inner-page/blog-slug-image.webp"
                      className="flex-1 h-9 px-3 rounded-lg bg-white/[0.08] border border-white/[0.12] text-[12px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                    />

                    <span className="w-16 h-9 rounded-lg overflow-hidden bg-[#180f33] border border-white/10 shrink-0 self-center">
                      <img
                        src={formData.innerImage}
                        alt="Inner Banner"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fallback) {
                            target.dataset.fallback = 'true';
                            target.src = '/admin-logo.jpg';
                          }
                        }}
                        className="w-full h-full object-cover"
                      />
                    </span>
                  </div>
                </div>
              </div>

              {/* Excerpt / Summary */}
              <div>
                <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                  Excerpt / Short Summary
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="A concise summary shown on blog cards and search results..."
                  value={formData.excerpt}
                  onChange={(e) => {
                    const nextExcerpt = e.target.value;
                    updateContentAndReadTime(formData.contentString, nextExcerpt, formData.title);
                  }}
                  className="w-full p-3 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] leading-relaxed"
                />
              </div>

              {/* Full Article Content */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[12px] font-semibold text-[#b9addb]">
                    Article Content (Separate paragraphs with blank lines)
                  </label>
                  <span className="text-[11px] text-[#fdd9a3]">
                    {formData.autoReadTimeWords} words typed
                  </span>
                </div>
                <textarea
                  rows={6}
                  required
                  placeholder="Write the full article content here. Hit enter twice to create a new paragraph..."
                  value={formData.contentString}
                  onChange={(e) => {
                    const nextContent = e.target.value;
                    updateContentAndReadTime(nextContent, formData.excerpt, formData.title);
                  }}
                  className="w-full p-3.5 rounded-xl bg-white/[0.08] border border-white/[0.12] text-[13.5px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3] leading-relaxed font-sans"
                />
              </div>

              {/* Tags & Featured Checkbox */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <div className="flex-1">
                  <label className="text-[12px] font-semibold text-[#b9addb] block mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="Numerology, Astrology, Guidance"
                    value={formData.tagsString}
                    onChange={(e) => setFormData({ ...formData, tagsString: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg bg-white/[0.08] border border-white/[0.12] text-[12.5px] text-[#f3eefb] focus:outline-none focus:border-[#fdd9a3]"
                  />
                </div>

                <label className="flex items-center gap-2 cursor-pointer self-start sm:self-center mt-3 sm:mt-4">
                  <input
                    type="checkbox"
                    checked={formData.featured}
                    onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                    className="accent-[#fdd9a3] w-4 h-4 rounded"
                  />
                  <span className="text-[13px] text-[#f3eefb]">Mark as Featured Article</span>
                </label>
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-white/20 text-[#b9addb] hover:text-white text-[13px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-full bg-[#fdd9a3] text-[#3a2468] font-bold text-[13px] hover:bg-[#ffd8a2] shadow-md transition-all cursor-pointer active:scale-95"
                >
                  {editingBlog
                    ? 'Save Changes'
                    : formData.status === 'Scheduled'
                    ? 'Schedule Article'
                    : 'Publish Article'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= DRAWER: ARTICLE QUICK PREVIEW ================= */}
      {previewBlog && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-[#1e1540] border-l border-[#fdd9a3]/30 h-full p-6 flex flex-col justify-between shadow-2xl overflow-y-auto">
            <div>
              {/* Drawer Top Header */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
                <span className="text-xs font-mono text-[#fdd9a3] uppercase tracking-wider">
                  {previewBlog.id} · {previewBlog.category}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewBlog(null)}
                  className="p-1 rounded-lg text-[#b9addb] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Images Preview: Inner Banner & Card Thumbnail */}
              <div className="space-y-3 mb-4">
                {/* Wide Inner Banner Preview */}
                <div className="relative h-44 rounded-xl overflow-hidden border border-white/10 bg-[#140c2e]">
                  <img
                    src={previewBlog.innerImage || previewBlog.image}
                    alt={`${previewBlog.title} Inner Banner`}
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.dataset.fallback) {
                        target.dataset.fallback = 'true';
                        target.src = '/admin-logo.jpg';
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/60 backdrop-blur-sm text-[11px] font-medium text-[#ffd8a2]">
                    Inner Article Banner
                  </div>
                  <span
                    className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-xs font-semibold backdrop-blur-md border ${
                      previewBlog.status === 'Published'
                        ? 'bg-[#3fd07a]/25 text-[#3fd07a] border-[#3fd07a]/40'
                        : previewBlog.status === 'Scheduled'
                        ? 'bg-blue-500/25 text-blue-300 border-blue-500/40'
                        : 'bg-[#fdd9a3]/25 text-[#fdd9a3] border-[#fdd9a3]/40'
                    }`}
                  >
                    {previewBlog.status}
                  </span>
                </div>

                {/* Card Thumbnail Preview Pill */}
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                  <div className="w-16 h-10 rounded-lg overflow-hidden shrink-0 border border-white/10 bg-[#180f33]">
                    <img
                      src={previewBlog.image}
                      alt="Card Thumbnail"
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
                  <div className="min-w-0">
                    <p className="text-xs text-[#fdd9a3] font-medium">Listing Card Thumbnail</p>
                    <p className="text-[11px] text-[#b9addb]">Used across blog grid &amp; table</p>
                  </div>
                </div>
              </div>

              {/* If Scheduled: Dedicated Banner */}
              {previewBlog.status === 'Scheduled' && previewBlog.scheduledAt && (
                <div className="p-3.5 rounded-xl bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-300 shrink-0" />
                  <span>
                    ⏰ Scheduled to go live on:{' '}
                    <strong className="text-white font-semibold">
                      {formatScheduledDateTime(previewBlog.scheduledAt)}
                    </strong>
                  </span>
                </div>
              )}

              {/* Article Title */}
              <h2 className="font-serif text-2xl text-[#f7d2a0] leading-snug font-normal mb-2">
                {previewBlog.title}
              </h2>

              {/* Metadata strip */}
              <div className="flex items-center gap-3 text-xs text-[#b9addb] pb-4 border-b border-white/10 mb-4 flex-wrap">
                <span>By {previewBlog.author}</span>
                <span>•</span>
                <span>{previewBlog.date}</span>
                <span>•</span>
                <span>{previewBlog.readTime}</span>
                <span>•</span>
                <span className="text-[#fdd9a3] font-mono">{previewBlog.views} reads</span>
              </div>

              {/* Excerpt */}
              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.08] mb-4">
                <p className="text-[11px] font-bold text-[#fdd9a3] uppercase tracking-wider mb-1">
                  Summary / Excerpt
                </p>
                <p className="text-[#f3eefb]/90 text-[13px] leading-relaxed italic">
                  "{previewBlog.excerpt}"
                </p>
              </div>

              {/* Full Paragraphs */}
              <div className="space-y-3.5 text-[14px] text-[#f3eefb]/90 leading-relaxed font-sans">
                {previewBlog.content.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>

              {/* Tags */}
              {previewBlog.tags && previewBlog.tags.length > 0 && (
                <div className="pt-4 border-t border-white/10 mt-5">
                  <p className="text-[11px] font-bold text-[#b9addb] uppercase tracking-wider mb-2">
                    Topic Tags
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {previewBlog.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-full text-xs bg-white/[0.05] text-[#b9addb] border border-white/10"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => {
                  setPreviewBlog(null);
                  handleOpenEdit(previewBlog);
                }}
                className="flex-1 py-2 rounded-full bg-[#fdd9a3] text-[#3a2468] text-[13px] font-bold hover:bg-[#ffd8a2] flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-md"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Article</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmBlog(previewBlog);
                }}
                className="py-2 px-3.5 rounded-full border border-rose-500/40 text-rose-300 hover:bg-rose-500/20 text-[13px] transition-colors cursor-pointer"
                title="Delete Article"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: DELETE CONFIRMATION ================= */}
      {deleteConfirmBlog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-[#221448] border border-rose-500/40 rounded-2xl shadow-2xl p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 mx-auto flex items-center justify-center mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-serif text-white font-normal mb-1">Delete Article?</h3>
            <p className="text-[13px] text-[#b9addb] mb-5 leading-normal">
              Are you sure you want to remove{' '}
              <strong className="text-white font-medium">"{deleteConfirmBlog.title}"</strong>? This
              action cannot be undone.
            </p>
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteConfirmBlog(null)}
                className="px-4 py-2 rounded-full border border-white/20 text-[#b9addb] hover:text-white text-[13px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteBlog(deleteConfirmBlog)}
                className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-[13px] shadow-lg transition-colors cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= PORTALED ROW ACTION MENU ================= */}
      {actionMenuBlogId &&
        actionMenuPos &&
        (() => {
          const menuPost = blogs.find((b) => b.id === actionMenuBlogId);
          if (!menuPost) return null;
          return createPortal(
            <>
              <div
                className="fixed inset-0 z-[9998]"
                onClick={() => {
                  setActionMenuBlogId(null);
                  setActionMenuPos(null);
                }}
              />
              <div
                style={{ top: actionMenuPos.top, left: actionMenuPos.left }}
                className="fixed z-[9999] w-48 bg-[#221448] border border-[#fdd9a3]/35 rounded-xl shadow-[0_14px_38px_rgba(0,0,0,0.55)] p-1.5 text-[13px] text-left"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActionMenuBlogId(null);
                    setActionMenuPos(null);
                    handleToggleStatus(menuPost);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#f3eefb] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4 text-[#3fd07a] shrink-0" />
                  <span>
                    {menuPost.status === 'Published' ? 'Switch to Draft' : 'Publish Now'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActionMenuBlogId(null);
                    setActionMenuPos(null);
                    handleDuplicate(menuPost);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#f3eefb] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-[#fdd9a3] shrink-0" />
                  <span>Duplicate Article</span>
                </button>

                <div className="my-1 border-t border-white/10" />

                <button
                  type="button"
                  onClick={() => {
                    setActionMenuBlogId(null);
                    setActionMenuPos(null);
                    setDeleteConfirmBlog(menuPost);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Delete Article</span>
                </button>
              </div>
            </>,
            document.body
          );
        })()}

      {/* ================= TOAST NOTIFICATION ================= */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#fdd9a3] text-[#3a2468] px-4 py-2.5 rounded-full font-bold text-[13px] shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3">
          <Check className="w-4 h-4 stroke-[3]" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};
