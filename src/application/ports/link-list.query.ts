import type {
  LinkListCriteria,
  LinkSummary,
} from '../link/types/list-links.types';

/** Read model for the admin link list: links joined with their click counts. */
export interface LinkListQuery {
  /** Lists links matching the criteria, sorted; click counts exclude bots. */
  list(criteria: LinkListCriteria): Promise<LinkSummary[]>;
}
