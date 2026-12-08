import { Component, Input, OnChanges, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

/**
 * ADDITIONAL FEATURE (not in the brief): Google Maps embed.
 * Uses the keyless embed URL, so no API key or billing account is needed.
 */
@Component({
  selector: 'app-map-embed',
  standalone: true,
  template: `
    @if (src) {
      <iframe class="map-frame" [src]="src" title="Google Map" loading="lazy"
              referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
    }
  `
})
export class MapEmbedComponent implements OnChanges {
  private readonly sanitizer = inject(DomSanitizer);

  @Input() query = '';
  src: SafeResourceUrl | null = null;

  ngOnChanges(): void {
    if (!this.query) {
      this.src = null;
      return;
    }
    const url = 'https://maps.google.com/maps?q=' + encodeURIComponent(this.query) + '&z=14&output=embed';
    this.src = this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }
}
