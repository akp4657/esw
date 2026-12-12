'use strict';

const _ = require('lodash');
const chokidar = require('chokidar');
const fs = require('fs');
const upath = require('upath');
const renderAssets = require('./render-assets');
const renderPug = require('./render-pug');
const renderScripts = require('./render-scripts');
const renderSCSS = require('./render-scss');

const baseUrl = process.env.SITE_BASE_URL || 'https://eswwrestling.com';

const watcher = chokidar.watch('src', {
    persistent: true,
});

let READY = false;

process.title = 'pug-watch';
process.stdout.write('Loading');
let allPugFiles = {};

watcher.on('add', filePath => _processFile(upath.normalize(filePath), 'add'));
watcher.on('change', filePath => _processFile(upath.normalize(filePath), 'change'));
watcher.on('ready', () => {
    READY = true;
});

_handleSCSS();

function _processFile(filePath, watchEvent) {
    
    if (!READY) {
        if (filePath.match(/\.pug$/)) {
            if (!filePath.match(/includes/) && !filePath.match(/mixins/) && !filePath.match(/\/pug\/layouts\//)) {
                allPugFiles[filePath] = true;
            }    
        }    
        process.stdout.write('.');
        return;
    }

    if (filePath.match(/\.pug$/)) {
        return _handlePug(filePath, watchEvent);
    }

    if (filePath.match(/\.scss$/)) {
        if (watchEvent === 'change') {
            return _handleSCSS(filePath, watchEvent);
        }
        return;
    }

    if (filePath.match(/src\/js\//)) {
        return renderScripts();
    }

    if (filePath.match(/src\/assets\//)) {
        return renderAssets();
    }

}

function _handlePug(filePath, watchEvent) {
    if (watchEvent === 'change') {
        if (filePath.match(/includes/) || filePath.match(/mixins/) || filePath.match(/\/pug\/layouts\//)) {
            return _renderAllPug();
        }
        return renderPug(filePath, _pugLocals(filePath));
    }
    if (!filePath.match(/includes/) && !filePath.match(/mixins/) && !filePath.match(/\/pug\/layouts\//)) {
        return renderPug(filePath, _pugLocals(filePath));
    }
}

function _pugLocals(filePath) {
    const locals = { baseUrl };
    if (filePath.endsWith('roster.pug')) {
        locals.wrestlers = JSON.parse(fs.readFileSync('./roster.json', 'utf8'));
    }
    if (filePath.endsWith('photos.pug')) {
        locals.galleries = JSON.parse(fs.readFileSync('./src/photo-galleries.json', 'utf8'));
    }
    return locals;
}

function _renderAllPug() {
    _.each(allPugFiles, (value, filePath) => {
        renderPug(filePath, _pugLocals(filePath));
    });
}

function _handleSCSS() {
    renderSCSS();
}