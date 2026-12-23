package com.shadowrun.game;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.zip.GZIPInputStream;

/** The Replays folder: one <id>.json per duel, the newest 100 kept (as in the Windows and Linux apps). No Android classes, so a PC can test it. */
final class ReplayFiles {
    static final int KEPT=100;
    // Largest unpacked replay, in bytes.
    static final int MAX_BYTES=16000000;
    private ReplayFiles() {}

    /** Unpacks a gzip replay into folder/<id>.json (through a temporary file, so a crash leaves the old copy) and deletes the oldest files. */
    static void store(File folder,String id,byte[] gzip,String readme) throws IOException {
        final byte[] json=unpack(gzip);
        if(!new String(json,StandardCharsets.UTF_8).contains("\"format\":\"ygo-replay\""))throw new IOException("Not a replay");
        if(!folder.isDirectory() && !folder.mkdirs())throw new IOException("Replays folder not created");
        final File note=new File(folder,"README.txt");
        final byte[] text=readme.getBytes(StandardCharsets.UTF_8);
        if(note.length()!=text.length)try(FileOutputStream out=new FileOutputStream(note)){out.write(text);}
        final File part=new File(folder,"replay.part"),file=new File(folder,id+".json");
        try(FileOutputStream out=new FileOutputStream(part)){out.write(json);}
        java.nio.file.Files.move(part.toPath(),file.toPath(),java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        trim(folder);
    }

    private static byte[] unpack(byte[] gzip) throws IOException {
        final ByteArrayOutputStream out=new ByteArrayOutputStream();
        try(GZIPInputStream in=new GZIPInputStream(new ByteArrayInputStream(gzip))){
            final byte[] buffer=new byte[32768];
            for(int n;(n=in.read(buffer))>0;){
                out.write(buffer,0,n);
                if(out.size()>MAX_BYTES)throw new IOException("Replay too large");
            }
        }
        return out.toByteArray();
    }

    // Only files the game named itself (64 hex digits) are ever deleted: anything else in the folder is the player's.
    private static void trim(File folder) {
        final String[] names=folder.list((dir,name) -> name.matches("[a-f0-9]{64}\\.json"));
        if(names==null || names.length<=KEPT)return;
        final TreeMap<String,File> byAge=new TreeMap<>();
        for(String name:names){final File f=new File(folder,name);byAge.put(String.format(Locale.ROOT,"%020d",f.lastModified())+name,f);}
        int extra=names.length-KEPT;
        for(File f:byAge.values()){if(extra--<=0)break;f.delete();}
    }
}
