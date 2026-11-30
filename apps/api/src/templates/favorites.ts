import { Injectable } from '@nestjs/common';
import type { User } from '@paperbird/schemas';
@Injectable()
export class TemplateFavorites {
  private stars = new Map<string, Set<string>>();
  private ids(u: User) {
    const k = JSON.stringify([u.workspace_id, u.id]);
    let set = this.stars.get(k);
    if (!set) {
      set = new Set();
      this.stars.set(k, set);
    }
    return set;
  }

  list(u: User) {
    return [...this.ids(u)];
  }
  set(u: User, id: string, on: boolean) {
    const ids = this.ids(u);
    if (on) ids.add(id);
    else ids.delete(id);
    return [...ids];
  }
}
