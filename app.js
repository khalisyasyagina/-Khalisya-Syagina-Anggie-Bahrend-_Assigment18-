    const basemapDark = 'https://basemap.mapid.io/styles/dark/style.json?key=69edbd326b53837be3ddfd17';
    const basemapStreet = 'https://basemap.mapid.io/styles/street-2d-building/style.json?key=69edbd326b53837be3ddfd17';
    const basemapSatelite = 'https://basemap.mapid.io/styles/satellite/style.json?key=69edbd326b53837be3ddfd17';

    //nanti kalau mau ganti ganti basemap, di style nya nnti tinggal panggil variabel nya aja
    const map = new maplibregl.Map({
    container:'map',
    style: basemapStreet, //ini basemapnya
    center: [95.318186, 5.551669],//koordinat wilayah yang bakal dipanggil, formatnya x y
    zoom: 13 //tinggkat zoomnya 0-22, 0 itu bisa seluruh dunia
})

// URL API data
const url_pariwisata = 'https://geoserver.mapid.io/layers_new/get_layer?api_key=4246a96e4ee94655b5c0f3104d630d95&layer_id=69edff1c1adb68b4b7d9c930&project_id=69edfefac37c0f35bb707850';
const url_admBandaAceh = 'https://geoserver.mapid.io/layers_new/get_layer?api_key=4246a96e4ee94655b5c0f3104d630d95&layer_id=69ee0c59c37c0f35bb732579&project_id=69edfefac37c0f35bb707850'

let hasilPariwisataData;    //untuk dipake isochrone

map.on('load', () =>{
      async function loadData(){            //membuat fungsi asyncronus
    //mengambil data pariwisata dari API
    const pariwisataResponse = await fetch(url_pariwisata);    //await dipake karena ini asyncronus
    //mengonversi respons menjadi format JSOn
    const pariwisataData = await pariwisataResponse.json();   //untuk ubah data jadi file json
    
    hasilPariwisataData = pariwisataData;     //untuk bisa diambil di fungsi execute di bawah (isochrone)

    //menampilkan data pariwisata di konsol untuk di verfikasi
    console.log(pariwisataResponse);
    console.log(pariwisataData);

    //menambah data pariwisata ke peta
    map.addSource('pariwisata', {
      type: 'geojson',
      data: pariwisataData,
    });

        //nambahin data baru khusus untuk peta cluster
        map.addSource('pariwisatacluster', {
            type: 'geojson',
            data: pariwisataData,
            cluster: true,        //untuk nampilin peta cluster nanti
            clusterRadius: 100,
        });

    //menambahakan layer titik pariwisata
    map.addLayer({
      id: 'PariwisataLayer',
      source: 'pariwisata',
      type: 'circle',
      paint: {
        //'circle-color': ['match', ['get', 'TIPE_2'], 'BIOSKOP', '#F9C80E', 'TEMPAT WISATA ALAM', '#F86624', 'TEMPAT WISATA BUDAYA DAN SEJARAH', '#EA3546', 'TEMPAT HIBURAN', '#662E9B', '#90BE6D'],
        'circle-color': '#EA3546',
        'circle-radius': 5,
        'circle-stroke-width': 1,
        'circle-stroke-color': '#FFFFFF'
      },
      layout:{
        'visibility': 'visible'
      }
    })

//menambah layer untuk heatmap
    map.addLayer({
          id: 'PariwisataHeatmap',
          source: 'pariwisata',
          type: 'heatmap',
          maxzoom: 14,
          paint: {
            "heatmap-weight": [
              "interpolate",
              ["linear"],
              ["get", "value"],
              0,
              0,
              10,
              1,
            ],
            "heatmap-intensity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              0,
              0.6,
              15,
              2,
            ],
            "heatmap-color": [
              "interpolate",
              ["linear"],
              ["heatmap-density"],
              0,
              "rgba(0,0,255,0)",
              0.1,
              "blue",
              0.3,
              "cyan",
              0.5,
              "lime",
              0.7,
              "yellow",
              1,
              "red",
            ],
            "heatmap-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              0,
              2,
              9,
              20,
              15,
              60,
            ],
            "heatmap-opacity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              8,
              1,
              14,
              0.3,
            ],
          },
          layout:{
            'visibility': 'visible'
      },
    });


//layer dalam bentuk cluster
    map.addLayer({
            id: 'PariwisataCluster',
            type: 'circle',
            source: 'pariwisatacluster',
            filter: ['has', 'point_count'], // HANYA menampilkan fitur yang punya point_count
            paint: {
                'circle-color': [
                    'step',
                    ['get', 'point_count'],
                    '#51d698ff', // Warna jika di bawah 10 titik
                    5,
                    '#f2f244ff', // Warna jika antara 10 - 20 titik
                    15,
                    '#f35415ff'  // Warna jika di atas 20 titik
                ],
                'circle-radius': [
                    'step',
                    ['get', 'point_count'],
                    10,  // Radius default
                    7, 15,
                    10, 30, // Jika titik > 10, radius jadi 30
                    20, 40  // Jika titik > 20, radius jadi 40
                ],
            },
            layout:{
                'visibility': 'visible'
        }
    });


//layer untuk cluster dlm angka
    map.addLayer({
        id: 'pariwisatacluster-count',
        type: 'symbol',
        source: 'pariwisatacluster',
        filter: ['has', 'point_count'],
        layout: {
            'text-field': '{point_count_abbreviated}', // Menampilkan angka
            'text-size': 12,
            'visibility': 'visible'
            },
    });


//layer untuk poin tunggal (biar ga kerumunan)
    map.addLayer({
        id: 'unclusteredpariwisata-layer',
        type: 'circle',
        source: 'pariwisatacluster',
        filter: ['!', ['has', 'point_count']], // HANYA menampilkan yang BUKAN cluster
        paint: {
            'circle-color': '#11b4da',
            'circle-radius': 6,
            'circle-stroke-width': 1,
            'circle-stroke-color': '#fff'
            },
            layout:{
                'visibility': 'visible'
        }
    });

//DATA ADM
    //mengambil data dari API
    const administrasiResponse = await fetch(url_admBandaAceh);    //await dipake karena ini asyncronus
    //mengonversi respons menjadi format JSOn
    const adminstrasiData = await administrasiResponse.json();   //untuk ubah data jadi file json
    
    //menambah data  ke peta
    map.addSource('administrasi', {
      type: 'geojson',
      data: adminstrasiData
    });

     //menambhakan layer
    map.addLayer({
      id: 'AdministrasiLayer',
      source: 'administrasi',
      type: 'fill',
      paint: {
        'fill-color': '#03CEA4',
        'fill-opacity': 0.5
      },
      layout:{
        'visibility': 'visible'
      }

    }, 'PariwisataLayer') // ini fungsinya biar si adm dibawah pariwisata tanpa perlu ubah posisi barisnya di js


    //TURF JS
    // //menghitung luas polygon (geojson)
    const luasBandaAceh = turf.area(adminstrasiData);        // didalam () geojson nya, satuan luas nya m2, kalau mau ubah harus diconvert
    console.log('Luas Banda Aceh', luasBandaAceh);

    const luasBandaAceh_km = turf.convertArea(luasBandaAceh, 'meters', 'kilometers');
    console.log('luas banda aceh in km2', luasBandaAceh_km);

    // // //mnecari centroid polygon
    // const centroidBandaAceh = turf.centroid(adminstrasiData);
    //             //ngenalin hasil turf (bentuknya geojson) ke maplibre
    //             map.addSource('centroid',{
    //             type: 'geojson',
    //             data: centroidBandaAceh,
    //             })
    //             //nampilin map nya
    //             map.addLayer({
    //                 id: 'centroidBandaAcehLayer',
    //                 source: 'centroid',
    //                 type: 'circle',
    //                 paint: {
    //                     'circle-color': '#fff',
    //                     'circle-radius': 20,
    //                 }
    //             })


  }
  loadData(); //diperlukan untuk memanggil data karena map nya menggunakan fungsi
})

//buat pop up
map.on('click', 'PariwisataLayer', (event)=>{     //event bisa disingkat e
  
  //buat dapetin koordinat dan feature kalau di klik
  const coordinates = event.lngLat;
  const features = event.features[0].properties;

  // buat nampilin data yang di klik di console
  console.log('Features', features);
  console.log('Hasil Klik', event);

  //ini buat konten html yang bakal keluar kalau di klik
  const html = `
    <div>
        <h1> Informasi Wisata </h1>
        <p> Nama Lokasi: "${features.NAMA}"<br>
        Tipe Wisata: ${features.TIPE_3}<br>
        Alamat: ${features.ALAMAT}
        </p>
    <div>
  `
  new maplibregl.Popup()    //buat popup
  .setHTML(html)            //atur konten html buat popup
  .setLngLat(coordinates)   //atur posisi popup
  .addTo(map);              //nambahin popup ke peta 
});

map.on('click', 'AdministrasiLayer', (event)=>{     //event bisa disingkat e
  
  const coordinates = event.lngLat;
  const features = event.features[0].properties;

  console.log('Features', features);
  console.log('Hasil Klik', event);

  const html = `
    <div>
        <h1><b> Selamat Datang di Banda Aceh^^ </b></h1>
        <p> Ayo pilih lokasi tujuan kamu!<br>
        Disini, jangan lupa pake <i>sunscreen</i> ya!
        </p>
    <div>
  `
  new maplibregl.Popup().setHTML(html).setLngLat(coordinates).addTo(map);
});


// Fungsi untuk mengubah gaya peta ke gaya satelit
window.updateStyleToSatellite = ()=>{
    map.setStyle(basemapSatelite);
    loadData(); // Memanggil fungsi loadData untuk memuat ulang data setelah mengubah gaya peta
}
// Fungsi untuk mengubah gaya peta ke gaya dark
window.updateStyleToDark = ()=>{
    map.setStyle(basemapDark)
    loadData(); // Memanggil fungsi loadData untuk memuat ulang data setelah mengubah gaya peta
}
// Fungsi untuk mengubah gaya peta ke gaya street
window.updateStyleToStreet = ()=>{
    map.setStyle(basemapStreet)
    loadData(); // Memanggil fungsi loadData untuk memuat ulang data setelah mengubah gaya peta
}

//buat toggle layer
window.toggleLayerPariwisata = () =>{
  const visibility = map.getLayoutProperty('PariwisataLayer', 'visibility')
  const nextState = visibility === 'visible' ? 'none' : 'visible';    //ini mirip kaya if else
  console.log('visibility', visibility);
  map.setLayoutProperty('PariwisataLayer', 'visibility', nextState);
}

window.toggleLayerAdministrasi = () =>{
  const visibility = map.getLayoutProperty('AdministrasiLayer', 'visibility')
  const nextState = visibility === 'visible' ? 'none' : 'visible';    //ini mirip kaya if else
  console.log('visibility', visibility);
  map.setLayoutProperty('AdministrasiLayer', 'visibility', nextState);
}

window.toggleLayerHeatmap = () =>{
    const visibility = map.getLayoutProperty('PariwisataHeatmap', 'visibility')
    const nextState = visibility === 'visible' ? 'none' : 'visible';    //ini mirip kaya if else
    console.log('visibility', visibility);
    map.setLayoutProperty('PariwisataHeatmap', 'visibility', nextState);
}

window.toggleLayerCluster = () =>{
    const visibility = map.getLayoutProperty('PariwisataCluster', 'visibility')
    const nextState = visibility === 'visible' ? 'none' : 'visible';    //ini mirip kaya if else
    console.log('visibility', visibility);
    map.setLayoutProperty('PariwisataCluster', 'visibility', nextState);
}

/**
 * setPaint: Mengubah properti visual (paint property) secara real-time.
 * Digunakan untuk mengganti warna atau opacity via slider/color picker.
 */
window.setPaintPariwisata = (value) => {
    map.setPaintProperty('PariwisataLayer', 'circle-color', value);
}
window.setPaintOpacityPariwisata = (value) => {
    map.setPaintProperty('PariwisataLayer', 'circle-opacity', value);
}

window.setPaintAdministrasi = (value) => {
    map.setPaintProperty('AdministrasiLayer', 'fill-color', value);
}
window.setPaintOpacityAdministrasi = (value) => {
    map.setPaintProperty('AdministrasiLayer', 'fill-opacity', value);
}

/**
 * applyFilter: Memfilter data pada PariwisataLayer.
 * Menggunakan operator '==' pada properti 'TIPE_2' atau atribut lainnya.
 */
// window.applyFilter = (key, val) => {
//     if (val === 'all') map.setFilter('Pariwisata Layer', null); // Tampilkan semua jika val 'all'
//     else map.setFilter('PariwisataLayer', ['==', ['get', key], val]);
// };

window.filterPariwisataType = (value)=>{
    if (value === 'all') map.setFilter('PariwisataLayer', null);
    else map.setFilter('PariwisataLayer', [
        '==',
        ['get', 'TIPE_2'],
        value
    ],
)
}


const buttonRun = document.getElementById('button-run');
buttonRun.addEventListener('click', ()=> execute());

//fungsi event listener untuk button run
async function execute(){

    const trasportasi = document.getElementById('transportasi').value; //dimasukin ke dalam async biar hasil analsisi bisa dinamis
    const waktu = document.getElementById('waktu').value;

    //menampilkan isochrone dari geomapid
    const baseurl = 'https://routing.mapid.io/isochrone';
    const apiKey = '69edbd326b53837be3ddfd17';
    const point = '5.555839,95.321712';
    const time = waktu;
    const profile = trasportasi;
    const url = `${baseurl}?key=${apiKey}&point=${point}&time_limit=${time}&profile=${profile}`;

    //hit api dgn fetch
    const isochroneResponse = await fetch(url);
    const isochroneData = await isochroneResponse.json();

    //ambil data isochrone dari response api
    const isochronegeojson = isochroneData.polygons[0];


    if(map.getSource('isochrone')){
      map.removeLayer('IsochroneLayer');
      map.removeSource('isochrone');
    }

    //nambahin source isochrone dan nampilin layer
    map.addSource('isochrone',{
      type: 'geojson',
      data: isochronegeojson
    })

    map.addLayer({
      id: 'IsochroneLayer',
      source: 'isochrone',
      type: 'fill',
      paint: {
        'fill-color': '#D1AC00',
        'fill-opacity': 0.5
      }
    })

    //untuk nampilin hasil analisis isochrone
    let resultString= "";
    for (let index = 0; index < hasilPariwisataData.features.length; index++) {
      //ambil data pariwisata
      const element = hasilPariwisataData.features[index];

      //ambil koordinat pariwisata
      const lat = element.geometry.coordinates[1];
      const lng = element.geometry.coordinates[0];

      //membuat point dan polygon
      const pt = turf.point([lng, lat]);
      const ply = turf.polygon(isochronegeojson.geometry.coordinates);

      //memberi tau mapliber titik pariwisata yg ada didalam si isochrone aja
      if(turf.booleanPointInPolygon(pt, ply)){
        //kalau iya nampilin pariwisata dalam jangkauan isochron
        resultString += `<li onclick="flyToLocation(${lng}, ${lat})" class="cursor-pointer hover:text-[#E3170A]"> Pariwisata ${element.properties.NAMA}</li>`;
      }
      //nampilin pariwisata
      document.getElementById('hasil').innerHTML = resultString;
    }

    window.flyToLocation = function(lng, lat){
      // console.log("Fly to:", lng, lat);

      map.flyTo({
        center: [lng, lat],
        zoom: 18
      });
    }

}


//buffer
const bufferbuttonRun = document.getElementById('button-buffer');
bufferbuttonRun.addEventListener('click', ()=> executeBuffer());

//masukin si buffer
async function executeBuffer(){
   //membuat value buffer terserah user
    const radius = document.getElementById('radius').value;
   
    const bufferpariwisata = turf.buffer(hasilPariwisataData, radius, {units: 'meters'});


   if(map.getSource('buffer-pariwisata')){
      map.getSource('buffer-pariwisata').setData(bufferpariwisata);
   } else {
      map.addSource('buffer-pariwisata',{
         type: 'geojson',
         data: bufferpariwisata,
      });

      map.addLayer({
         id: 'bufferpariwisatalayer',
         source: 'buffer-pariwisata',
         type: 'fill',
         paint: {
            'fill-color': '#eb11dd',
            'fill-opacity': 0.5
         }
      });
    }
}








//   const waktu = document.getElementById('duration').value;
//   const motor = document.getElementById('motorcycle').value;
//   const jalan = document.getElementById('foot').value;
//   const run = document.getElementById('button-run');

//   run.addEventListener('click', ()=> execute());

// async function execute(){
//       //menampilkan isochrone dari geomapid
//     const baseurl = 'https://routing.mapid.io/isochrone';
//     const apiKey = '69edbd326b53837be3ddfd17';
//     const point = '5.555833, 95.321747';
//     const time = waktu;
//     const profile = 
//     const url = `${baseurl}?key=${apiKey}&point=${point}&time_limit=${time}&profile=${profile}`;

//     //hit api dgn fetch
//     const isochroneResponse = await fetch(url);
//     const isochroneData = await isochroneResponse.json();

//     //ambil day aisochrone dari response api
//     const isochronegeojson = isochroneData.polygons[0];

//     //nambahin source isochrone dan nampilin layer
//     map.addSource('isochrone',{
//       type: 'geojson',
//       data: isochronegeojson
//     })

//     map.addLayer({
//       id: 'IsochroneLayer',
//       source: 'isochrone',
//       type: 'fill',
//       paint: {
//         'fill-color': '#D1AC00',
//         'fill-opacity': 0.5
//       }
//     })
// }


// // /**
// //  * ISOCHRONE
// //  * 
// //  */
// //       const MAP_SERVICE_KEY = "68da7e7d06823ed3f510cc48";
// //       const DEFAULT_THEME = "street-new-generation";


      // map.on("load", function () {
      //   const run = document.getElementById("button-run");

      //   run.addEventListener("click", () => execute());

      //   async function execute() {
      //     const profile = document.querySelector(
      //       'input[name="profile"]:checked'
      //     ).value;
      //     const duration = document.getElementById("duration").value;
      //     const loading = document.getElementById("loading");

      //     loading.style.display = "block";
      //     run.style.display = "none";



      //     let resultString = "";
      //     for (let index = 0; index < pariwisataDataResult.features.length; index++) {
      //       const element = pariwisataDataResult.features[index];

      //       const lat = element.geometry.coordinates[1];
      //       const lng = element.geometry.coordinates[0];

      //       const pt = turf.point([lng, lat]);
      //       const poly = turf.polygon(isochronegeojson.geometry.coordinates);

      //       if (turf.booleanPointInPolygon(pt, poly)) {
      //         resultString += `<li>Pariwisata ${element.properties.NAMA}</li>`;
      //       }
      //     }

      //     document.getElementById("result").innerHTML = resultString;
        
      //     loading.style.display = "none";
      //     run.style.display = "block";
      //   }
      // });