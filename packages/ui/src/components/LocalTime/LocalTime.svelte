<script lang="ts">
interface Props {
  /** ISO date. */
  value: string;
  /** Adds the hour to the date. */
  hour?: boolean;
}

const { value, hour = false }: Props = $props();
const fallback = $derived(
  new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(value)),
);
</script>

<local-time data-hour={hour ? "" : undefined}
  ><time datetime={value}>{fallback}</time></local-time
>
