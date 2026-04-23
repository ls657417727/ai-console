#!/bin/bash
echo "=============================================================="
echo "***Startup model-console config refresh***"

if [ $SCHOOL_NAME ]; then
    echo "config school name =" $SCHOOL_NAME
    sed -i 's|\("SCHOOL_NAME"\s*:\s*"\)[^\"]*\(".*\)|\1'${SCHOOL_NAME}'\2|g' /usr/share/nginx/html/model-console/config.js
fi

if [ $BASE_URL ]; then
    echo "config rest url =" $BASE_URL
    sed -i 's|\("BASE_URL"\s*:\s*"\)[^\"]*\(".*\)|\1'${BASE_URL}'\2|g' /usr/share/nginx/html/model-console/config.js
fi

if [ $TOKEN_NAME ]; then
    echo "config token name =" $TOKEN_NAME
    sed -i 's|\("TOKEN_NAME"\s*:\s*"\)[^\"]*\(".*\)|\1'${TOKEN_NAME}'\2|g' /usr/share/nginx/html/model-console/config.js
fi

if [ $CAS_PATH ]; then
    echo "config cas_path =" $CAS_PATH
    CAS_PATH_TRANSLATION=$(echo "$CAS_PATH" | sed 's/&/\\&/g')
    sed -i 's|\("CAS_PATH"\s*:\s*"\)[^\"]*\(".*\)|\1'${CAS_PATH_TRANSLATION}'\2|g' /usr/share/nginx/html/model-console/config.js
fi

if [ $SYSTEM_NAME ]; then
    echo "config system_name =" $SYSTEM_NAME
    sed -i 's|\("SYSTEM_NAME"\s*:\s*"\)[^\"]*\(".*\)|\1'${SYSTEM_NAME}'\2|g' /usr/share/nginx/html/model-console/config.js
fi

if [ $ATAI_DOMAIN ]; then
    echo "config atai_domain =" $ATAI_DOMAIN
    sed -i 's|\("ATAI_DOMAIN"\s*:\s*"\)[^\"]*\(".*\)|\1'${ATAI_DOMAIN}'\2|g' /usr/share/nginx/html/model-console/config.js
fi

if [ $CLIENT_DOMAIN ]; then
    echo "config client_domain =" $CLIENT_DOMAIN
    sed -i 's|\("CLIENT_DOMAIN"\s*:\s*"\)[^\"]*\(".*\)|\1'${CLIENT_DOMAIN}'\2|g' /usr/share/nginx/html/model-console/config.js
fi
if [ $CLIENT_H5_DOMAIN ]; then
    echo "config client_h5_domain =" $CLIENT_H5_DOMAIN
    sed -i 's|\("CLIENT_H5_DOMAIN"\s*:\s*"\)[^\"]*\(".*\)|\1'${CLIENT_H5_DOMAIN}'\2|g' /usr/share/nginx/html/model-console/config.js
fi
if [ $MODEL_DOMAIN ]; then
    echo "config model_domain =" $MODEL_DOMAIN
    sed -i 's|\("MODEL_DOMAIN"\s*:\s*"\)[^\"]*\(".*\)|\1'${MODEL_DOMAIN}'\2|g' /usr/share/nginx/html/model-console/config.js
fi


echo "=============================================================="
