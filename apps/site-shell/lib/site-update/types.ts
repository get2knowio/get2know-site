/** Shapes shared by the site update: build script, CMS server and dashboard (spec 014). */

/** Something that is, or was, on the public site. */
export interface LiveEntry {
  /** `posts`, `projects`, `merch`, or the slug of a single item such as `about`. */
  collection: string;
  id: string;
  title: string;
  slug?: string;
  /** When its published copy was last changed. */
  updatedAt: string;
}

export type FindingKind = 'name' | 'address' | 'repository' | 'image' | 'unpublished-page';

/** A place in the finished site, in words, with the CMS entry to open if there is one. */
export interface FindingPlace {
  label: string;
  entry?: { collection: string; id: string };
}

/** One detail of one unpublished entry, and where it turned up. */
export interface Finding {
  kind: FindingKind;
  /** The entry that isn't public. Absent when it has been deleted. */
  entry?: { collection: string; id: string };
  title: string;
  places: FindingPlace[];
}

/** A published project whose page went without its release and license (spec 018, FR-026). */
export interface UnreadRepository {
  id: string;
  title: string;
}

/** What `build:static` hands to the deploy step and back to the CMS. */
export interface BuildReport {
  /** Everything published when the build started. */
  entries: LiveEntry[];
  findings: Finding[];
  /** Addresses of projects that were public and have been taken down. They forward to the Projects page. */
  withdrawn: string[];
  /** Projects whose repository GitHub didn't answer for. */
  unread: UnreadRepository[];
}
