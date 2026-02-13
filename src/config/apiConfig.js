const BOX_KEYS = [
  // จัดลำดับให้ UI Function Name และ Stored อยู่ด้านหน้าสุด (ชิดซ้าย)
  'UIFunctionName',
  'Name_Stored',
  'ServiceName',
  'ProjectBase_API_Name',
  'Name_API_ControllerName',
  'Name_API_Function',
]

// จาก schema_ADILibrary.json: แต่ละ Box ใช้ value = id, text = ชื่อแสดง
const BOX_LIST_FIELDS = {
  ServiceName: { valueKey: 'id_UI_ServiceName', textKey: 'uI_ServiceName' },
  UIFunctionName: { valueKey: 'id_UI_Function', textKey: 'name_UIFunction' },
  ProjectBase_API_Name: { valueKey: 'id_API_ProjectBase', textKey: 'ProjectBase_Name' },
  Name_API_ControllerName: { valueKey: 'id_Controller', textKey: 'ControllerName' },
  Name_API_Function: { valueKey: 'id_API_Function', textKey: 'Name_API_Function' },
  Name_Stored: { valueKey: 'id_Stored', textKey: 'Name_Stored' },
}

// field id ที่ได้จาก API Mapping (Get_Mapping_By_StoredId / Get_Mapping_By_UiFunctionId)
// ใช้สำหรับเอาไป match กับ list เดิมในแต่ละ Box
const BOX_MAP_ID_FIELDS = {
  ServiceName: 'Id_UI_ServiceName',
  UIFunctionName: 'Id_UI_Function',
  ProjectBase_API_Name: 'Id_API_ProjectBase',
  Name_API_ControllerName: 'Id_Controller',
  Name_API_Function: 'Id_API_Function',
  Name_Stored: 'Id_Stored',
}

export async function loadApiConfig() {
  // ใช้ค่า config แบบ static ในไฟล์นี้เลย
  // ไม่ต้องอ่านจากไฟล์ JSON ภายนอก (เช่น /config/apiConfig.json) อีกต่อไป
  return {
    baseUrl: 'http://10.88.88.3:5552',
    // baseUrl: 'http://localhost:8012',
    subApis: {
      ServiceName: '/api/GetMap/Get_ADM_UI_Service',
      UIFunctionName: '/api/GetMap/Get_ADM_Function_UI',
      ProjectBase_API_Name: '/api/GetMap/Get_ADM_API_ProjectName',
      Name_API_ControllerName: '/api/GetMap/Get_ADM_API_Controller',
      Name_API_Function: '/api/GetMap/Get_FunctionName_API',
      Name_DataBase: '/api/GetMap/Get_DataBaseName_API',
      Name_Stored: '/api/GetMap/Get_StoredName_API',
      Get_ADM_Map_Project_API: '/api/GetMap/Get_ADM_Map_Project_API',
      Get_ADM_Map_API_Store: '/api/GetMap/Get_ADM_Map_API_Store',
      Get_Mapping_By_UiFunctionId: '/api/GetMap/Get_Mapping_By_UiFunctionId',
      Get_Mapping_By_StoredId: '/api/GetMap/Get_Mapping_By_StoredId',
      Get_All_MapFunction: '/api/GetMap/Get_All_MapFunction',
    },
  }
}

export function getApiUrl(config, boxKey) {
  const base = (config?.baseUrl ?? '').replace(/\/$/, '')
  const path = config?.subApis?.[boxKey] ?? `/${boxKey}`
  const sub = path.startsWith('/') ? path : `/${path}`
  return base ? `${base}${sub}` : sub
}

export { BOX_KEYS, BOX_LIST_FIELDS, BOX_MAP_ID_FIELDS }
