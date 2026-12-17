import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../environments/environment';

@Pipe({
  name: 'mediaUrl',
  standalone: true,
})
export class MediaUrlPipe implements PipeTransform {
  transform(mediaPath: string | null | undefined): string {
    if (!mediaPath || !mediaPath.startsWith('/uploads/')) {
      return mediaPath ?? '';
    }

    const backendOrigin = environment.apiUrl.replace(/\/api\/?$/, '');
    return `${backendOrigin}${mediaPath}`;
  }
}
