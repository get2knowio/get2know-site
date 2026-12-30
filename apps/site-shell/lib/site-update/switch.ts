/**
 * The switch that keeps everything here off the live site (spec 016, FR-003).
 *
 * The CMS image made from the redesign has it on until launch
 * (deploy/Dockerfile), so the new design can be tried with real content.
 * Bulk imports turn it on too, so that they don't build the site for each entry.
 */
export const updatesAreOff = (): boolean => process.env.DISABLE_PUBLISH_PIPELINE === '1';
