import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Check, Loader2, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import {
  createEventProject,
  createGalleryImage,
  deleteEventProject,
  deleteGalleryImage,
  fetchAllEvents,
  fetchAllGalleryImages,
  updateEventProject,
  updateGalleryImage,
} from '../../services/eventService';
import { deletePublicAssetByUrl } from '../../services/storageService';
import type { EventProject, GalleryImage } from '../../types/database';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { slugify } from '../../utils/formatters';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

const EVENT_TYPES = [
  'Nikah',
  'Mehndi / Mayon',
  'Barat',
  'Walima',
  'Wedding Car Decoration',
  'Bridal Flower Jewelry',
  'Marquee Decoration',
  'Outdoor Lighting',
  'Room / Masehri Decoration',
  'Other Events',
] as const;

interface EventFormState {
  title: string;
  slug: string;
  category: string;
  location: string;
  description: string;
  cover_image: string;
  gallery_images: string[];
  is_featured: boolean;
  is_published: boolean;
  display_order: string;
}

const EMPTY_EVENT_FORM: EventFormState = {
  title: '',
  slug: '',
  category: EVENT_TYPES[0],
  location: 'Daska',
  description: '',
  cover_image: '',
  gallery_images: [],
  is_featured: false,
  is_published: true,
  display_order: '0',
};

interface GalleryFormState {
  image_url: string;
  title: string;
  description: string;
  category: string;
  display_order: string;
  is_published: boolean;
}

const EMPTY_GALLERY_FORM: GalleryFormState = {
  image_url: '',
  title: '',
  description: '',
  category: EVENT_TYPES[0],
  display_order: '0',
  is_published: true,
};

export default function EventPortfolioManagement() {
  useDocumentTitle('Event Portfolio & Gallery · Admin');

  const [activeTab, setActiveTab] = useState<'events' | 'gallery'>('events');
  const [events, setEvents] = useState<EventProject[]>([]);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [galleryCategoryFilter, setGalleryCategoryFilter] = useState('all');

  // Event modal state
  const [eventEditorOpen, setEventEditorOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventProject | null>(null);
  const [eventSlugTouched, setEventSlugTouched] = useState(false);
  const [eventForm, setEventForm] = useState<EventFormState>(EMPTY_EVENT_FORM);
  const [eventFormError, setEventFormError] = useState<string | null>(null);
  const [savingEvent, setSavingEvent] = useState(false);
  const [deleteEventTarget, setDeleteEventTarget] = useState<EventProject | null>(null);
  const [deletingEvent, setDeletingEvent] = useState(false);

  // Gallery modal state
  const [galleryEditorOpen, setGalleryEditorOpen] = useState(false);
  const [editingGallery, setEditingGallery] = useState<GalleryImage | null>(null);
  const [galleryForm, setGalleryForm] = useState<GalleryFormState>(EMPTY_GALLERY_FORM);
  const [galleryFormError, setGalleryFormError] = useState<string | null>(null);
  const [savingGallery, setSavingGallery] = useState(false);
  const [deleteGalleryTarget, setDeleteGalleryTarget] = useState<GalleryImage | null>(null);
  const [deletingGallery, setDeletingGallery] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);

  const newEventUploadsRef = useRef<Set<string>>(new Set());
  const removedEventImagesRef = useRef<Set<string>>(new Set());
  const newGalleryUploadsRef = useRef<Set<string>>(new Set());
  const removedGalleryImagesRef = useRef<Set<string>>(new Set());

  async function loadAll() {
    setLoading(true);
    setLoadError(null);
    const [eventsRes, galleryRes] = await Promise.all([
      fetchAllEvents(),
      fetchAllGalleryImages(),
    ]);
    if (eventsRes.unconfigured || galleryRes.unconfigured) {
      setUnconfigured(true);
    } else if (eventsRes.error || galleryRes.error) {
      setLoadError(eventsRes.error ?? galleryRes.error ?? 'Failed to load portfolio.');
    } else {
      setEvents(eventsRes.data ?? []);
      setGallery(galleryRes.data ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadAll();
  }, []);

  const galleryCategories = useMemo(() => {
    const set = new Set<string>();
    for (const item of gallery) {
      if (item.category) set.add(item.category);
    }
    return Array.from(set).sort();
  }, [gallery]);

  const filteredGallery = useMemo(() => {
    if (galleryCategoryFilter === 'all') return gallery;
    return gallery.filter((item) => item.category === galleryCategoryFilter);
  }, [gallery, galleryCategoryFilter]);

  function flashNotice(message: string) {
    setActionError(null);
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 3500);
  }

  // ---- Event Project handlers ----
  function openCreateEvent() {
    newEventUploadsRef.current.clear();
    removedEventImagesRef.current.clear();
    setEditingEvent(null);
    setEventSlugTouched(false);
    setEventForm({
      ...EMPTY_EVENT_FORM,
      display_order: String(events.length + 1),
    });
    setEventFormError(null);
    setEventEditorOpen(true);
  }

  function openEditEvent(project: EventProject) {
    newEventUploadsRef.current.clear();
    removedEventImagesRef.current.clear();
    setEditingEvent(project);
    setEventSlugTouched(true);
    setEventForm({
      title: project.title,
      slug: project.slug,
      category: project.category || EVENT_TYPES[0],
      location: project.location ?? '',
      description: project.description ?? '',
      cover_image: project.cover_image ?? '',
      gallery_images: Array.isArray(project.gallery_images) ? [...project.gallery_images] : [],
      is_featured: project.is_featured,
      is_published: project.is_published,
      display_order: String(project.display_order ?? 0),
    });
    setEventFormError(null);
    setEventEditorOpen(true);
  }

  function closeEventEditor(discardUploads = true) {
    if (discardUploads && newEventUploadsRef.current.size > 0) {
      for (const url of newEventUploadsRef.current) {
        void deletePublicAssetByUrl('event-images', url);
      }
    }
    newEventUploadsRef.current.clear();
    removedEventImagesRef.current.clear();
    setEventEditorOpen(false);
    setEditingEvent(null);
    setEventFormError(null);
  }

  async function handleSaveEvent(e: FormEvent) {
    e.preventDefault();
    setEventFormError(null);

    const title = eventForm.title.trim();
    const slug = slugify(eventForm.slug.trim() || title);
    const displayOrder = Number(eventForm.display_order);

    if (title.length < 2) {
      setEventFormError('Project title must be at least 2 characters.');
      return;
    }
    if (!slug) {
      setEventFormError('Please enter a valid slug.');
      return;
    }
    const duplicate = events.find(
      (ev) => ev.slug.toLowerCase() === slug.toLowerCase() && ev.id !== editingEvent?.id
    );
    if (duplicate) {
      setEventFormError(`The slug "${slug}" is already used by "${duplicate.title}".`);
      return;
    }

    setSavingEvent(true);
    const payload = {
      title,
      slug,
      category: eventForm.category.trim() || EVENT_TYPES[0],
      location: eventForm.location.trim() || null,
      description: eventForm.description.trim() || null,
      cover_image: eventForm.cover_image.trim() || eventForm.gallery_images[0] || null,
      gallery_images: eventForm.gallery_images,
      is_featured: eventForm.is_featured,
      is_published: eventForm.is_published,
      display_order: Number.isFinite(displayOrder) ? Math.trunc(displayOrder) : 0,
    };

    const res = editingEvent
      ? await updateEventProject(editingEvent.id, payload)
      : await createEventProject(payload);
    setSavingEvent(false);

    if (res.error || !res.data) {
      setEventFormError(res.error ?? 'Failed to save event project.');
      return;
    }

    for (const oldUrl of removedEventImagesRef.current) {
      void deletePublicAssetByUrl('event-images', oldUrl);
    }

    const saved = res.data;
    setEvents((prev) =>
      editingEvent ? prev.map((ev) => (ev.id === saved.id ? saved : ev)) : [saved, ...prev]
    );
    flashNotice(editingEvent ? `Updated "${saved.title}".` : `Created "${saved.title}".`);
    closeEventEditor(false);
  }

  async function handleToggleEvent(
    project: EventProject,
    field: 'is_published' | 'is_featured'
  ) {
    setTogglingId(`${project.id}-${field}`);
    setActionError(null);
    const res = await updateEventProject(project.id, { [field]: !project[field] });
    setTogglingId(null);
    if (res.error || !res.data) {
      setActionError(res.error ?? 'Failed to update event project.');
      return;
    }
    setEvents((prev) => prev.map((ev) => (ev.id === project.id ? res.data! : ev)));
  }

  async function handleConfirmDeleteEvent() {
    if (!deleteEventTarget) return;
    setDeletingEvent(true);
    setActionError(null);
    const res = await deleteEventProject(deleteEventTarget.id);
    setDeletingEvent(false);

    if (res.error) {
      setActionError(res.error);
      setDeleteEventTarget(null);
      return;
    }

    if (deleteEventTarget.cover_image) {
      void deletePublicAssetByUrl('event-images', deleteEventTarget.cover_image);
    }
    for (const url of deleteEventTarget.gallery_images ?? []) {
      void deletePublicAssetByUrl('event-images', url);
    }

    setEvents((prev) => prev.filter((ev) => ev.id !== deleteEventTarget.id));
    flashNotice(`Deleted "${deleteEventTarget.title}".`);
    setDeleteEventTarget(null);
  }

  // ---- Gallery handlers ----
  function openCreateGallery() {
    newGalleryUploadsRef.current.clear();
    removedGalleryImagesRef.current.clear();
    setEditingGallery(null);
    setGalleryForm({
      ...EMPTY_GALLERY_FORM,
      display_order: String(gallery.length + 1),
    });
    setGalleryFormError(null);
    setGalleryEditorOpen(true);
  }

  function openEditGallery(item: GalleryImage) {
    newGalleryUploadsRef.current.clear();
    removedGalleryImagesRef.current.clear();
    setEditingGallery(item);
    setGalleryForm({
      image_url: item.image_url,
      title: item.title ?? '',
      description: item.description ?? '',
      category: item.category ?? EVENT_TYPES[0],
      display_order: String(item.display_order ?? 0),
      is_published: item.is_published,
    });
    setGalleryFormError(null);
    setGalleryEditorOpen(true);
  }

  function closeGalleryEditor(discardUploads = true) {
    if (discardUploads && newGalleryUploadsRef.current.size > 0) {
      for (const url of newGalleryUploadsRef.current) {
        void deletePublicAssetByUrl('gallery-images', url);
      }
    }
    newGalleryUploadsRef.current.clear();
    removedGalleryImagesRef.current.clear();
    setGalleryEditorOpen(false);
    setEditingGallery(null);
    setGalleryFormError(null);
  }

  async function handleSaveGallery(e: FormEvent) {
    e.preventDefault();
    setGalleryFormError(null);

    if (!galleryForm.image_url.trim()) {
      setGalleryFormError('Please upload an image or provide a valid image URL.');
      return;
    }

    const displayOrder = Number(galleryForm.display_order);
    setSavingGallery(true);
    const payload = {
      image_url: galleryForm.image_url.trim(),
      title: galleryForm.title.trim() || null,
      description: galleryForm.description.trim() || null,
      category: galleryForm.category.trim() || null,
      display_order: Number.isFinite(displayOrder) ? Math.trunc(displayOrder) : 0,
      is_published: galleryForm.is_published,
    };

    const res = editingGallery
      ? await updateGalleryImage(editingGallery.id, payload)
      : await createGalleryImage(payload);
    setSavingGallery(false);

    if (res.error || !res.data) {
      setGalleryFormError(res.error ?? 'Failed to save gallery image.');
      return;
    }

    for (const oldUrl of removedGalleryImagesRef.current) {
      void deletePublicAssetByUrl('gallery-images', oldUrl);
    }

    const saved = res.data;
    setGallery((prev) =>
      editingGallery ? prev.map((g) => (g.id === saved.id ? saved : g)) : [saved, ...prev]
    );
    flashNotice(editingGallery ? 'Gallery image updated.' : 'Gallery image published.');
    closeGalleryEditor(false);
  }

  async function handleToggleGalleryPublish(item: GalleryImage) {
    setTogglingId(`g-${item.id}`);
    setActionError(null);
    const res = await updateGalleryImage(item.id, { is_published: !item.is_published });
    setTogglingId(null);
    if (res.error || !res.data) {
      setActionError(res.error ?? 'Failed to update gallery visibility.');
      return;
    }
    setGallery((prev) => prev.map((g) => (g.id === item.id ? res.data! : g)));
  }

  async function handleConfirmDeleteGallery() {
    if (!deleteGalleryTarget) return;
    setDeletingGallery(true);
    setActionError(null);
    const res = await deleteGalleryImage(deleteGalleryTarget.id);
    setDeletingGallery(false);

    if (res.error) {
      setActionError(res.error);
      setDeleteGalleryTarget(null);
      return;
    }

    void deletePublicAssetByUrl('gallery-images', deleteGalleryTarget.image_url);
    setGallery((prev) => prev.filter((g) => g.id !== deleteGalleryTarget.id));
    flashNotice('Gallery image deleted.');
    setDeleteGalleryTarget(null);
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DEDAD0] pb-6">
        <div>
          <p className="text-xs tracking-[0.12em] uppercase text-[#174B38] font-medium mb-2">
            Wedding &amp; Event Styling
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#292B26]">
            Event Portfolio &amp; Gallery
          </h1>
          <p className="mt-2 text-sm text-[#5C5E56] leading-relaxed max-w-2xl">
            Manage full wedding decoration case studies and standalone event gallery photos. Only
            published items appear on the public website.
          </p>
        </div>

        <button
          type="button"
          disabled={unconfigured || loading}
          onClick={activeTab === 'events' ? openCreateEvent : openCreateGallery}
          className="inline-flex items-center gap-2 h-10 px-5 text-sm font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50 transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{activeTab === 'events' ? 'Add Event Project' : 'Add Gallery Image'}</span>
        </button>
      </div>

      {unconfigured && (
        <SupabaseNotice
          title="Supabase Connection Required"
          message="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to manage event projects and gallery images."
        />
      )}
      {loadError && <SupabaseNotice title="Unable to Load Portfolio" message={loadError} variant="error" />}
      {actionError && <SupabaseNotice title="Action Failed" message={actionError} variant="error" />}

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 border border-[#174B38]/30 bg-[#DCE6D9]/60 px-4 py-3 text-sm text-[#174B38]"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {!unconfigured && !loadError && (
        <>
          {/* Tabs */}
          <div className="flex items-center gap-1 border-b border-[#DEDAD0]">
            <button
              type="button"
              onClick={() => setActiveTab('events')}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'events'
                  ? 'border-[#174B38] text-[#174B38]'
                  : 'border-transparent text-[#5C5E56] hover:text-[#292B26]'
              }`}
            >
              Event Projects ({events.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('gallery')}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'gallery'
                  ? 'border-[#174B38] text-[#174B38]'
                  : 'border-transparent text-[#5C5E56] hover:text-[#292B26]'
              }`}
            >
              Gallery Images ({gallery.length})
            </button>
          </div>

          {loading ? (
            <div className="bg-white border border-[#DEDAD0] p-10 flex items-center justify-center gap-2 text-sm text-[#5C5E56]">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Loading portfolio…</span>
            </div>
          ) : activeTab === 'events' ? (
            events.length === 0 ? (
              <div className="bg-white border border-[#DEDAD0] p-10 text-center space-y-2">
                <p className="font-display text-2xl text-[#292B26]">No event projects yet</p>
                <p className="text-sm text-[#5C5E56]">
                  Add Nikah stages, Mehndi setups, Barat/Walima decor, or floral car projects.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {events.map((project) => (
                  <article
                    key={project.id}
                    className="border border-[#DEDAD0] bg-white flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-[#F7F4EC] overflow-hidden border-b border-[#DEDAD0]">
                      {project.cover_image ? (
                        <img
                          src={project.cover_image}
                          alt={project.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-[#5C5E56]">
                          No cover image
                        </div>
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col gap-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.08em] text-[#174B38] font-medium">
                          {project.category}
                          {project.location ? ` · ${project.location}` : ''}
                        </p>
                        <h3 className="font-display text-xl font-medium text-[#292B26] mt-0.5 line-clamp-1">
                          {project.title}
                        </h3>
                        <p className="text-xs text-[#5C5E56] mt-1 font-mono">
                          {project.gallery_images?.length ?? 0} gallery photo
                          {(project.gallery_images?.length ?? 0) === 1 ? '' : 's'}
                        </p>
                      </div>

                      <div className="mt-auto pt-3 border-t border-[#DEDAD0]/70 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={togglingId === `${project.id}-is_published`}
                            onClick={() => void handleToggleEvent(project, 'is_published')}
                            className={`px-2 py-1 text-[11px] font-medium border ${
                              project.is_published
                                ? 'border-[#174B38]/40 bg-[#DCE6D9]/60 text-[#174B38]'
                                : 'border-[#DEDAD0] bg-[#F7F4EC] text-[#5C5E56]'
                            }`}
                          >
                            {project.is_published ? 'Published' : 'Draft'}
                          </button>
                          <button
                            type="button"
                            disabled={togglingId === `${project.id}-is_featured`}
                            onClick={() => void handleToggleEvent(project, 'is_featured')}
                            aria-label={project.is_featured ? 'Unfeature project' : 'Feature project'}
                            className={`p-1.5 border ${
                              project.is_featured
                                ? 'border-[#B98272] bg-[#B98272]/15 text-[#8A5647]'
                                : 'border-[#DEDAD0] text-[#5C5E56]'
                            }`}
                          >
                            <Star
                              className="w-3.5 h-3.5"
                              fill={project.is_featured ? 'currentColor' : 'none'}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditEvent(project)}
                            aria-label={`Edit ${project.title}`}
                            className="p-1.5 border border-[#DEDAD0] text-[#292B26] hover:bg-[#F7F4EC]"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteEventTarget(project)}
                            aria-label={`Delete ${project.title}`}
                            className="p-1.5 border border-[#DEDAD0] text-[#9E3F3F] hover:bg-[#9E3F3F]/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-4">
              {galleryCategories.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGalleryCategoryFilter('all')}
                    className={`px-3 py-1.5 text-xs font-medium border ${
                      galleryCategoryFilter === 'all'
                        ? 'border-[#174B38] bg-[#174B38] text-[#F7F4EC]'
                        : 'border-[#DEDAD0] bg-white text-[#292B26]'
                    }`}
                  >
                    All
                  </button>
                  {galleryCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGalleryCategoryFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-medium border ${
                        galleryCategoryFilter === cat
                          ? 'border-[#174B38] bg-[#174B38] text-[#F7F4EC]'
                          : 'border-[#DEDAD0] bg-white text-[#292B26]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              {filteredGallery.length === 0 ? (
                <div className="bg-white border border-[#DEDAD0] p-10 text-center space-y-2">
                  <p className="font-display text-2xl text-[#292B26]">No gallery images yet</p>
                  <p className="text-sm text-[#5C5E56]">
                    Upload wedding decor, floral jewelry, or marquee photos to populate the Event
                    Gallery.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {filteredGallery.map((item) => (
                    <div
                      key={item.id}
                      className="border border-[#DEDAD0] bg-white flex flex-col"
                    >
                      <div className="aspect-square bg-[#F7F4EC] overflow-hidden border-b border-[#DEDAD0]">
                        <img
                          src={item.image_url}
                          alt={item.title || 'Event gallery photo'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-3 flex-1 flex flex-col gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#292B26] truncate">
                            {item.title || 'Untitled Photo'}
                          </p>
                          <p className="text-[11px] text-[#5C5E56] truncate">
                            {item.category || 'Uncategorized'}
                          </p>
                        </div>
                        <div className="mt-auto pt-2 border-t border-[#DEDAD0]/70 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={togglingId === `g-${item.id}`}
                            onClick={() => void handleToggleGalleryPublish(item)}
                            className={`px-2 py-0.5 text-[11px] font-medium border ${
                              item.is_published
                                ? 'border-[#174B38]/40 bg-[#DCE6D9]/60 text-[#174B38]'
                                : 'border-[#DEDAD0] bg-[#F7F4EC] text-[#5C5E56]'
                            }`}
                          >
                            {item.is_published ? 'Published' : 'Hidden'}
                          </button>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditGallery(item)}
                              aria-label="Edit gallery photo"
                              className="p-1.5 border border-[#DEDAD0] text-[#292B26] hover:bg-[#F7F4EC]"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteGalleryTarget(item)}
                              aria-label="Delete gallery photo"
                              className="p-1.5 border border-[#DEDAD0] text-[#9E3F3F] hover:bg-[#9E3F3F]/10"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Event Project Modal */}
      {eventEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
          className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto p-4 sm:p-6 bg-[#292B26]/55"
        >
          <form
            onSubmit={handleSaveEvent}
            className="w-full max-w-3xl bg-white border border-[#DEDAD0] shadow-xl my-6"
          >
            <div className="px-6 py-4 border-b border-[#DEDAD0] flex items-center justify-between">
              <h2
                id="event-modal-title"
                className="font-display text-2xl font-medium text-[#292B26]"
              >
                {editingEvent ? 'Edit Event Project' : 'Add Event Project'}
              </h2>
              <button
                type="button"
                onClick={() => closeEventEditor(true)}
                className="p-1 text-[#5C5E56] hover:text-[#292B26]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {eventFormError && (
                <p
                  role="alert"
                  className="text-sm text-[#9E3F3F] bg-[#9E3F3F]/8 border border-[#9E3F3F]/20 px-4 py-3"
                >
                  {eventFormError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Project Title *</label>
                  <input
                    type="text"
                    required
                    value={eventForm.title}
                    onChange={(e) => {
                      const nextTitle = e.target.value;
                      setEventForm((prev) => ({
                        ...prev,
                        title: nextTitle,
                        slug: eventSlugTouched ? prev.slug : slugify(nextTitle),
                      }));
                    }}
                    placeholder="e.g., Pastel Floral Nikah Stage — Daska"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">URL Slug *</label>
                  <input
                    type="text"
                    required
                    value={eventForm.slug}
                    onChange={(e) => {
                      setEventSlugTouched(true);
                      setEventForm((prev) => ({ ...prev, slug: e.target.value }));
                    }}
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Event Type *</label>
                  <select
                    value={eventForm.category}
                    onChange={(e) =>
                      setEventForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  >
                    {EVENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Location / City</label>
                  <input
                    type="text"
                    value={eventForm.location}
                    onChange={(e) =>
                      setEventForm((prev) => ({ ...prev, location: e.target.value }))
                    }
                    placeholder="Daska / Sialkot / Gujranwala"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-medium text-[#292B26]">Description</label>
                  <textarea
                    rows={3}
                    value={eventForm.description}
                    onChange={(e) =>
                      setEventForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    placeholder="Describe the floral palette, stage design, drapes, and lighting setup…"
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Display Order</label>
                  <input
                    type="number"
                    step="1"
                    value={eventForm.display_order}
                    onChange={(e) =>
                      setEventForm((prev) => ({ ...prev, display_order: e.target.value }))
                    }
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
              </div>

              <div className="border-t border-[#DEDAD0] pt-4">
                <ImageUploader
                  label="Cover Image"
                  bucket="event-images"
                  folder="covers"
                  values={eventForm.cover_image ? [eventForm.cover_image] : []}
                  onChange={(urls) =>
                    setEventForm((prev) => ({ ...prev, cover_image: urls[0] ?? '' }))
                  }
                  onTrackNewUpload={(url) => newEventUploadsRef.current.add(url)}
                  onMarkRemovedExisting={(url) => removedEventImagesRef.current.add(url)}
                />
              </div>

              <div className="border-t border-[#DEDAD0] pt-4">
                <ImageUploader
                  label="Project Gallery Images"
                  bucket="event-images"
                  folder="projects"
                  values={eventForm.gallery_images}
                  onChange={(gallery_images) =>
                    setEventForm((prev) => ({ ...prev, gallery_images }))
                  }
                  multiple
                  maxImages={12}
                  onTrackNewUpload={(url) => newEventUploadsRef.current.add(url)}
                  onMarkRemovedExisting={(url) => removedEventImagesRef.current.add(url)}
                />
              </div>

              <div className="border-t border-[#DEDAD0] pt-4 flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-2 text-sm text-[#292B26] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={eventForm.is_published}
                    onChange={(e) =>
                      setEventForm((prev) => ({ ...prev, is_published: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#174B38]"
                  />
                  <span>Published on Website</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#292B26] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={eventForm.is_featured}
                    onChange={(e) =>
                      setEventForm((prev) => ({ ...prev, is_featured: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#174B38]"
                  />
                  <span>Featured Project</span>
                </label>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#DEDAD0] bg-[#F7F4EC]/50 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={savingEvent}
                onClick={() => closeEventEditor(true)}
                className="h-10 px-4 text-sm font-medium border border-[#DEDAD0] bg-white text-[#292B26] hover:bg-[#F7F4EC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEvent}
                className="inline-flex items-center gap-2 h-10 px-6 text-sm font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
              >
                {savingEvent && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{editingEvent ? 'Save Changes' : 'Create Project'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Gallery Image Modal */}
      {galleryEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-modal-title"
          className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto p-4 sm:p-6 bg-[#292B26]/55"
        >
          <form
            onSubmit={handleSaveGallery}
            className="w-full max-w-xl bg-white border border-[#DEDAD0] shadow-xl my-8"
          >
            <div className="px-6 py-4 border-b border-[#DEDAD0] flex items-center justify-between">
              <h2
                id="gallery-modal-title"
                className="font-display text-2xl font-medium text-[#292B26]"
              >
                {editingGallery ? 'Edit Gallery Image' : 'Add Gallery Image'}
              </h2>
              <button
                type="button"
                onClick={() => closeGalleryEditor(true)}
                className="p-1 text-[#5C5E56] hover:text-[#292B26]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {galleryFormError && (
                <p
                  role="alert"
                  className="text-sm text-[#9E3F3F] bg-[#9E3F3F]/8 border border-[#9E3F3F]/20 px-4 py-3"
                >
                  {galleryFormError}
                </p>
              )}

              <ImageUploader
                label="Gallery Photo *"
                bucket="gallery-images"
                folder="portfolio"
                values={galleryForm.image_url ? [galleryForm.image_url] : []}
                onChange={(urls) =>
                  setGalleryForm((prev) => ({ ...prev, image_url: urls[0] ?? '' }))
                }
                onTrackNewUpload={(url) => newGalleryUploadsRef.current.add(url)}
                onMarkRemovedExisting={(url) => removedGalleryImagesRef.current.add(url)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Title / Caption</label>
                  <input
                    type="text"
                    value={galleryForm.title}
                    onChange={(e) => setGalleryForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., Fresh Rose Bridal Car"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Category</label>
                  <select
                    value={galleryForm.category}
                    onChange={(e) =>
                      setGalleryForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  >
                    {EVENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#292B26]">Description</label>
                <textarea
                  rows={2}
                  value={galleryForm.description}
                  onChange={(e) =>
                    setGalleryForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Optional caption shown on hover or lightbox view"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Display Order</label>
                  <input
                    type="number"
                    step="1"
                    value={galleryForm.display_order}
                    onChange={(e) =>
                      setGalleryForm((prev) => ({ ...prev, display_order: e.target.value }))
                    }
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-sm text-[#292B26] cursor-pointer sm:pt-5">
                  <input
                    type="checkbox"
                    checked={galleryForm.is_published}
                    onChange={(e) =>
                      setGalleryForm((prev) => ({ ...prev, is_published: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#174B38]"
                  />
                  <span>Published on Website</span>
                </label>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#DEDAD0] bg-[#F7F4EC]/50 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={savingGallery}
                onClick={() => closeGalleryEditor(true)}
                className="h-10 px-4 text-sm font-medium border border-[#DEDAD0] bg-white text-[#292B26] hover:bg-[#F7F4EC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingGallery}
                className="inline-flex items-center gap-2 h-10 px-6 text-sm font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
              >
                {savingGallery && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{editingGallery ? 'Save Changes' : 'Add Photo'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteEventTarget)}
        title="Delete Event Project?"
        description={
          <>
            Permanently delete <strong className="text-[#292B26]">{deleteEventTarget?.title}</strong>{' '}
            and its uploaded images?
          </>
        }
        confirmLabel="Delete Project"
        loading={deletingEvent}
        onConfirm={() => void handleConfirmDeleteEvent()}
        onCancel={() => {
          if (!deletingEvent) setDeleteEventTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteGalleryTarget)}
        title="Delete Gallery Image?"
        description="Permanently remove this image from the Event Gallery and storage?"
        confirmLabel="Delete Image"
        loading={deletingGallery}
        onConfirm={() => void handleConfirmDeleteGallery()}
        onCancel={() => {
          if (!deletingGallery) setDeleteGalleryTarget(null);
        }}
      />
    </div>
  );
}
