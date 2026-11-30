import type { Document, User } from '@paperbird/schemas';
export function canCreateDocument(user: User) {
  return user.role !== 'admin';
}
export function documentAccess(u: User, d: Document) {
  const local = u.workspace_id === d.workspace_id;
  const admin = local && u.role === 'admin';
  const author = local && !admin && d.authors.includes(u.id);
  const body = author || (local && !admin && d.reader_ids.includes(u.id));
  return {
    metadata: admin || body,
    body,
    edit: author && !['pending_review', 'in_review'].includes(d.status),
    remove: local && !admin && d.created_by === u.id && !d.is_submitted,
  };
}
