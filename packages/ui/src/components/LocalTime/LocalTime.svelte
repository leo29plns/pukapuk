<script lang="ts">
interface Props {
  /** ISO date. */
  value: string;
  /** Language and region that the date is written for. */
  locale: string;
  /** Adds the hour to the date. */
  hour?: boolean;
}

const { value, locale, hour = false }: Props = $props();
const fallback = $derived(
  new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(value)),
);
</script>

<local-time lang={locale} data-hour={hour ? "" : undefined}
  ><time datetime={value}>{fallback}</time></local-time
>
