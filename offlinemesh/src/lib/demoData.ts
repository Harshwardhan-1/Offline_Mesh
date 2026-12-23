import type { DemoDocument } from '../types/document'

export const demoDocuments: DemoDocument[] = [
  { id: 'launch-plan', title: 'Q1 Product Launch Plan', excerpt: 'A focused plan for the next release, launch readiness, and shared priorities.', modified: 'Edited 12 min ago', modifiedDetail: 'Today, 10:42 AM', author: 'Alex Rivera', color: '#C85A32' },
  { id: 'research-notes', title: 'Customer Research Notes', excerpt: 'Themes and opportunities from recent interviews with early teams.', modified: 'Edited yesterday', modifiedDetail: 'Yesterday, 4:18 PM', author: 'Maya Kapoor', color: '#A06A43' },
  { id: 'team-retreat', title: 'Team Retreat Ideas', excerpt: 'A shared place to collect agendas, venues, and memorable details.', modified: 'Edited Mar 18', modifiedDetail: 'Mar 18, 2:05 PM', author: 'Jordan Lee', color: '#7D7059' },
  { id: 'brand-voice', title: 'Brand Voice Guide', excerpt: 'Principles that keep our writing clear, useful, and recognizably ours.', modified: 'Edited Mar 14', modifiedDetail: 'Mar 14, 9:30 AM', author: 'Alex Rivera', color: '#8B5E4A' },
]

export const draftDocument: DemoDocument = { id: 'new-demo-document', title: 'Untitled document', excerpt: 'A new sample document for this interface demonstration.', modified: 'Created just now', modifiedDetail: 'Just now', author: 'You', color: '#C85A32' }
