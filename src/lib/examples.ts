import type { Place } from './dataset.ts'

/**
 * The original mapbR example tileset. Its public token comes from the build
 * (VITE_NYPD_MAPBOX_TOKEN, kept out of the repo); without it the tileset form
 * offers no example to fill in.
 */
export const NYPD_TILESET = {
  token: (import.meta.env?.VITE_NYPD_MAPBOX_TOKEN as string | undefined) ?? '',
  tileset: 'mapbox://12parkl.61uo1wcn',
  sourceLayer: 'NYPD_Complaint_Data_Historic-811nyd',
  countProp: 'occ',
  timeProp: 'time',
}

export const NYPD_FILE = 'data/nypd-complaints-2013-15.mpbr.gz'

/** Neighbourhood centroids used to name atlas squares on the NYPD example. */
export const NYC_PLACES: Place[] = [
  ['Inwood', 40.8677, -73.9212], ['Washington Heights', 40.8417, -73.9394], ['Harlem', 40.8116, -73.9465],
  ['East Harlem', 40.7957, -73.9389], ['Upper West Side', 40.787, -73.9754], ['Upper East Side', 40.7736, -73.9566],
  ['Midtown', 40.7549, -73.984], ['Chelsea', 40.7465, -74.0014], ['Murray Hill', 40.7479, -73.9757],
  ['Greenwich Village', 40.7336, -74.0027], ['East Village', 40.7265, -73.9815], ['Lower East Side', 40.715, -73.9843],
  ['Financial District', 40.7075, -74.0113], ['Mott Haven', 40.809, -73.9229], ['Hunts Point', 40.8094, -73.8803],
  ['Morrisania', 40.8292, -73.9067], ['Fordham', 40.8615, -73.89], ['Soundview', 40.8259, -73.8636],
  ['Riverdale', 40.89, -73.9126], ['Pelham Bay', 40.8506, -73.8331], ['Williamsbridge', 40.8787, -73.8574],
  ['Parkchester', 40.8382, -73.8566], ['Williamsburg', 40.7081, -73.9571], ['Greenpoint', 40.7305, -73.9515],
  ['Bushwick', 40.6944, -73.9213], ['Bedford-Stuyvesant', 40.6872, -73.9418], ['Downtown Brooklyn', 40.6955, -73.9874],
  ['Park Slope', 40.671, -73.9814], ['Crown Heights', 40.6694, -73.9422], ['Brownsville', 40.6629, -73.9097],
  ['East New York', 40.659, -73.8759], ['Flatbush', 40.6409, -73.9624], ['Sunset Park', 40.6455, -74.0124],
  ['Bay Ridge', 40.626, -74.0299], ['Bensonhurst', 40.602, -73.9939], ['Canarsie', 40.6402, -73.906],
  ['Sheepshead Bay', 40.5865, -73.9442], ['Coney Island', 40.5755, -73.9707], ['Flatlands', 40.6215, -73.9387],
  ['Long Island City', 40.7447, -73.9485], ['Astoria', 40.7644, -73.9235], ['Jackson Heights', 40.7557, -73.8831],
  ['Flushing', 40.7675, -73.8331], ['Jamaica', 40.7027, -73.789], ['Ridgewood', 40.7043, -73.9018],
  ['Forest Hills', 40.7185, -73.8448], ['Corona', 40.745, -73.8642], ['Far Rockaway', 40.605, -73.7554],
  ['Ozone Park', 40.6794, -73.8507], ['Bayside', 40.7686, -73.7771], ['Fresh Meadows', 40.7335, -73.7801],
  ['Rockaway Beach', 40.586, -73.811], ['St. George', 40.6437, -74.0736], ['Port Richmond', 40.6355, -74.1254],
  ['New Springville', 40.5885, -74.1599], ['Great Kills', 40.5543, -74.1563], ['Tottenville', 40.5083, -74.2366],
  ['New Dorp', 40.5739, -74.1162],
].map(([name, lat, lon]) => ({ name: name as string, lat: lat as number, lon: lon as number }))
