import {
  CURRICULUM_SUBJECTS,
  allMarkdownTopics,
  getAllSubjects,
  getTopicById as registryGetTopicById,
  matchesSubject,
  toSlug as registryToSlug,
} from '../contentRegistry';

/**
 * Compatibility facade over contentRegistry.js so all pages (Search, Bookmarks,
 * Revision, and Progress analytics) share the exact same canonical topic IDs and
 * 22-subject taxonomy without duplicating import.meta.glob loaders.
 */

export const toSlug = registryToSlug;

export const formatSubjectName = (rawSubject) => {
  if (!rawSubject) return 'General';
  const match = CURRICULUM_SUBJECTS.find(
    (s) => s.slug === toSlug(rawSubject) || matchesSubject(rawSubject, s.slug)
  );
  if (match) return match.shortTitle;

  return String(rawSubject)
    .split(/[-_ ]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

export const loadAllTopics = () => {
  return [...allMarkdownTopics].sort((a, b) => {
    if (a.importance === 'high' && b.importance !== 'high') return -1;
    if (b.importance === 'high' && a.importance !== 'high') return 1;
    return a.title.localeCompare(b.title);
  });
};

export const allTopics = loadAllTopics();

export const getSubjects = () => {
  return getAllSubjects()
    .map((subj) => ({
      name: subj.shortTitle,
      title: subj.title,
      slug: subj.slug,
      subjectId: subj.id,
      topics: subj.topics,
      topicCount: subj.topics.length,
      categories: Array.from(new Set(subj.topics.map((t) => t.category).filter(Boolean))),
    }))
    .filter((subj) => subj.topicCount > 0)
    .sort((a, b) => b.topicCount - a.topicCount);
};

export const getTopicById = (idOrSlug) => {
  return registryGetTopicById(idOrSlug);
};

export const getTopicsBySubject = (subjectSlug) => {
  return allTopics.filter(
    (t) => matchesSubject(t.subjectId, subjectSlug) || matchesSubject(t.subject, subjectSlug)
  );
};
